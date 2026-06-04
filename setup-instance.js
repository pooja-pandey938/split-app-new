const http = require("http");
const fs = require("fs");
const path = require("path");

const HOST = "localhost:8080";
const AUTH = Buffer.from("admin:admin").toString("base64");

function api(method, urlPath, body) {
  return new Promise((resolve, reject) => {
    const opts = {
      hostname: "localhost",
      port: 8080,
      path: urlPath,
      method,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: "Basic " + AUTH,
      },
    };
    const data = body ? JSON.stringify(body) : null;
    if (data) opts.headers["Content-Length"] = Buffer.byteLength(data);
    const req = http.request(opts, (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(d) });
        } catch {
          resolve({ status: res.statusCode, body: d });
        }
      });
    });
    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

async function step(label, fn) {
  process.stdout.write(`  ${label} ... `);
  try {
    await fn();
    process.stdout.write("OK\n");
  } catch (e) {
    process.stdout.write("FAIL: " + e.message + "\n");
  }
}

function extractScript(xmlPath) {
  const xml = fs.readFileSync(xmlPath, "utf8");
  const match = xml.match(/<script><!\[CDATA\[([\s\S]*?)\]\]><\/script>/);
  if (!match) throw new Error("No CDATA script found in " + xmlPath);
  return match[1].trim();
}

async function createTable(name, label, fields) {
  const t = await api("POST", "/api/now/table/sys_db_object", { name, label });
  if (t.status !== 201) throw new Error(t.body?.error?.message || JSON.stringify(t.body));
  const sysId = t.body.result.sys_id;
  for (const f of fields) {
    await api("POST", "/api/now/table/sys_dictionary", { table: name, ...f });
  }
  return sysId;
}

async function run() {
  console.log("Setting up Split App on localhost:8080\n");

  // 1. Tables
  console.log("Creating tables...");
  await step("x_split_group", () =>
    createTable("x_split_group", "Group", [
      { name: "name", type: "string", max_length: "100", mandatory: true },
      { name: "description", type: "string", max_length: "4000", mandatory: false },
    ])
  );
  await step("x_split_expense", () =>
    createTable("x_split_expense", "Expense", [
      { name: "description", type: "string", max_length: "200", mandatory: true },
      { name: "amount", type: "decimal", max_length: "20", mandatory: true, decimal_precision: "2" },
      { name: "date", type: "date", mandatory: true },
      { name: "category", type: "string", max_length: "50", mandatory: false },
      { name: "split_type", type: "string", max_length: "20", mandatory: true },
      { name: "payer", type: "reference", reference: "sys_user", mandatory: true },
      { name: "group", type: "reference", reference: "x_split_group", mandatory: true },
    ])
  );
  await step("x_split_settlement", () =>
    createTable("x_split_settlement", "Settlement", [
      { name: "from_user", type: "reference", reference: "sys_user", mandatory: true },
      { name: "to_user", type: "reference", reference: "sys_user", mandatory: true },
      { name: "amount", type: "decimal", max_length: "20", mandatory: true, decimal_precision: "2" },
      { name: "group", type: "reference", reference: "x_split_group", mandatory: true },
    ])
  );
  await step("x_split_group_member", () =>
    createTable("x_split_group_member", "Group Member", [
      { name: "group", type: "reference", reference: "x_split_group", mandatory: true },
      { name: "user", type: "reference", reference: "sys_user", mandatory: true },
    ])
  );

  // 2. Script Includes
  console.log("\nCreating script includes...");
  await step("SplitGroupAPI", async () => {
    const script = extractScript(
      path.join(__dirname, "sn-backend", "sys_script_include", "SplitGroupAPI.xml")
    );
    await api("POST", "/api/now/table/sys_script_include", {
      name: "SplitGroupAPI",
      access: "public",
      script,
    });
  });
  await step("SplitGroupUtils", async () => {
    const script = extractScript(
      path.join(__dirname, "sn-backend", "sys_script_include", "SplitGroupUtils.xml")
    );
    await api("POST", "/api/now/table/sys_script_include", {
      name: "SplitGroupUtils",
      access: "public",
      script,
    });
  });

  // 3. REST API definition
  console.log("\nCreating REST API...");
  await step("REST endpoint /api/x_split/x_split", async () => {
    // Create the REST API definition
    const def = await api("POST", "/api/now/table/sys_ws_definition", {
      name: "x_split",
      api_version: "1.0",
      base_path: "/api/x_split/x_split",
      description: "Split App REST API",
      requires_authentication: true,
    });
    if (def.status !== 201) throw new Error(JSON.stringify(def.body));
    const defId = def.body.result.sys_id;

    // Create each operation
    const ops = [
      { name: "getGroups", http_method: "GET", relative_path: "/groups",
        script: `(function process(req, resp) { try { var api = new SplitGroupAPI(); var r = api.getGroups(); resp.setStatus(200); resp.setBody({ result: JSON.parse(r) }); } catch(e) { resp.setStatus(400); resp.setBody({ error: e.message }); } })(request, response);` },
      { name: "createGroup", http_method: "POST", relative_path: "/groups",
        script: `(function process(req, resp) { try { var api = new SplitGroupAPI(); var r = api.createGroup(req.body.data || {}); resp.setStatus(201); resp.setBody({ result: JSON.parse(r) }); } catch(e) { resp.setStatus(400); resp.setBody({ error: e.message }); } })(request, response);` },
      { name: "getExpenses", http_method: "GET", relative_path: "/groups/{group_id}/expenses",
        script: `(function process(req, resp) { try { var api = new SplitGroupAPI(); var r = api.getExpenses(req.pathParams.group_id); resp.setStatus(200); resp.setBody({ result: JSON.parse(r) }); } catch(e) { resp.setStatus(400); resp.setBody({ error: e.message }); } })(request, response);` },
      { name: "createExpense", http_method: "POST", relative_path: "/groups/{group_id}/expenses",
        script: `(function process(req, resp) { try { var api = new SplitGroupAPI(); var r = api.createExpense(req.pathParams.group_id, req.body.data || {}); resp.setStatus(201); resp.setBody({ result: JSON.parse(r) }); } catch(e) { resp.setStatus(400); resp.setBody({ error: e.message }); } })(request, response);` },
      { name: "getBalances", http_method: "GET", relative_path: "/groups/{group_id}/balances",
        script: `(function process(req, resp) { try { var api = new SplitGroupAPI(); var r = api.getBalances(req.pathParams.group_id); resp.setStatus(200); resp.setBody({ result: JSON.parse(r) }); } catch(e) { resp.setStatus(400); resp.setBody({ error: e.message }); } })(request, response);` },
      { name: "createSettlement", http_method: "POST", relative_path: "/groups/{group_id}/settlements",
        script: `(function process(req, resp) { try { var api = new SplitGroupAPI(); var r = api.createSettlement(req.pathParams.group_id, req.body.data || {}); resp.setStatus(201); resp.setBody({ result: JSON.parse(r) }); } catch(e) { resp.setStatus(400); resp.setBody({ error: e.message }); } })(request, response);` },
      { name: "getDashboard", http_method: "GET", relative_path: "/user/dashboard",
        script: `(function process(req, resp) { try { var api = new SplitGroupAPI(); var r = api.getDashboard(gs.getUserID()); resp.setStatus(200); resp.setBody({ result: JSON.parse(r) }); } catch(e) { resp.setStatus(400); resp.setBody({ error: e.message }); } })(request, response);` },
    ];

    for (const op of ops) {
      await api("POST", "/api/now/table/sys_ws_operation", {
        ...op,
        web_service_definition: defId,
      });
    }
  });

  console.log("\n=== Setup complete! ===");
  console.log("Refresh http://localhost:8080/split_app.do");
}

run().catch((e) => {
  console.error("\nSetup failed:", e.message);
  process.exit(1);
});
