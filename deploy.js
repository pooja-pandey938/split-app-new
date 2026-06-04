const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");

const INSTANCE = process.env.SN_INSTANCE || "dev000000.service-now.com";
const USERNAME = process.env.SN_USERNAME || "admin";
const PASSWORD = process.env.SN_PASSWORD || "";

function parseHost(host) {
  let h = host;
  let protocol = "http";
  if (h.startsWith("https://")) { protocol = "https"; h = h.slice(8); }
  else if (h.startsWith("http://")) { protocol = "http"; h = h.slice(7); }
  const idx = h.lastIndexOf(":");
  if (idx > 0) {
    return { hostname: h.slice(0, idx), port: parseInt(h.slice(idx + 1), 10), protocol };
  }
  return { hostname: h, port: protocol === "http" ? 80 : 443, protocol };
}

function snRequest(method, urlPath, body) {
  return new Promise((resolve, reject) => {
    const { hostname, port, protocol } = parseHost(INSTANCE);
    const transport = protocol === "http" ? http : https;
    const opts = {
      hostname,
      port,
      path: urlPath,
      method,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: "Basic " + Buffer.from(`${USERNAME}:${PASSWORD}`).toString("base64"),
      },
    };
    if (body && typeof body === "object" && !Buffer.isBuffer(body)) {
      opts.headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }
    opts.headers["Content-Length"] = body ? Buffer.byteLength(body) : 0;
    const req = transport.request(opts, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

async function step(label, fn) {
  process.stdout.write(`[  ] ${label} ... `);
  try {
    await fn();
    process.stdout.write("OK\n");
  } catch (e) {
    process.stdout.write("FAIL\n");
    console.error(`  Error: ${e.message}`);
    throw e;
  }
}

async function deployBundle() {
  const bundlePath = path.join(__dirname, "lit-widget", "dist", "split-app-bundle.js");
  if (!fs.existsSync(bundlePath)) {
    throw new Error("Build not found. Run `npm run build` first.");
  }
  const bundle = fs.readFileSync(bundlePath, "utf8");
  const existing = await snRequest("GET", "/api/now/table/sys_ui_script?sysparm_query=name%3Dsplit_app_bundle");
  if (existing.body?.result?.length > 0) {
    const sysId = existing.body.result[0].sys_id;
    await snRequest("PUT", `/api/now/table/sys_ui_script/${sysId}`, { script: bundle });
  } else {
    await snRequest("POST", "/api/now/table/sys_ui_script", {
      name: "split_app_bundle",
      description: "Split App Lit bundle",
      script: bundle,
      active: true,
    });
  }
}

async function deployWidgetJson() {
  const widgetPath = path.join(__dirname, "seismic-widget", "widget.json");
  if (!fs.existsSync(widgetPath)) return;
  const widgetDef = JSON.parse(fs.readFileSync(widgetPath, "utf8"));
  const existing = await snRequest("GET", `/api/now/table/sp_widget?sysparm_query=name%3D${widgetDef.name}`);
  if (existing.body?.result?.length > 0) {
    const sysId = existing.body.result[0].sys_id;
    await snRequest("PUT", `/api/now/table/sp_widget/${sysId}`, {
      client_script: widgetDef.client_scripts?.join("\n") || "",
      css: "",
    });
  } else {
    await snRequest("POST", "/api/now/table/sp_widget", {
      name: widgetDef.name,
      title: widgetDef.title,
      description: widgetDef.description,
      template: widgetDef.template,
      client_script: widgetDef.client_scripts?.join("\n") || "",
    });
  }
}

async function deployBackend() {
  const xmlDir = path.join(__dirname, "sn-backend");
  if (!fs.existsSync(xmlDir)) return;
  const walk = (dir) => {
    const files = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) files.push(...walk(full));
      else if (entry.name.endsWith(".xml")) files.push(full);
    }
    return files;
  };
  for (const xmlFile of walk(xmlDir)) {
    const xml = fs.readFileSync(xmlFile, "utf8");
    const boundary = "----WebKitFormBoundary7MA4YWxkTrZu0gW";
    const formData =
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="${path.basename(xmlFile)}"\r\n` +
      `Content-Type: application/xml\r\n\r\n${xml}\r\n` +
      `--${boundary}--\r\n`;
    await snRequest("POST", "/api/now/import/u_table_updater", formData);
  }
}

async function deploy() {
  console.log(`Deploying Split App to ${INSTANCE}\n`);
  try {
    await step("Deploy lit-widget bundle as sys_ui_script", deployBundle);
    await step("Deploy seismic widget definition", deployWidgetJson);
    // await step("Import SN backend update sets", deployBackend);
    console.log("\nAll deployments completed successfully.");
  } catch {
    console.error("\nDeployment failed. Check errors above.");
    process.exit(1);
  }
}

deploy();
