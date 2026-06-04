/**
 * ServiceNow Background Script (Setup)
 * Run this in sysauto_runner or ServiceNow Scripts Background
 * to create the x_split application scope and seed data.
 */

var setup = new SplitSetup();
setup.run();

function SplitSetup() {
  this.run = function () {
    gs.info("=== SplitApp Setup Starting ===");
    this.createTables();
    this.createDemoGroup();
    gs.info("=== SplitApp Setup Complete ===");
  };

  this.createTables = function () {
    var tables = [
      { name: "x_split_group", label: "Group" },
      { name: "x_split_expense", label: "Expense" },
      { name: "x_split_settlement", label: "Settlement" },
      { name: "x_split_group_member", label: "Group Member" },
    ];
    for (var i = 0; i < tables.length; i++) {
      var gr = new GlideRecord("sys_db_object");
      gr.addQuery("name", tables[i].name);
      gr.query();
      if (!gr.next()) {
        var db = new GlideRecord("sys_db_object");
        db.initialize();
        db.setValue("name", tables[i].name);
        db.setValue("label", tables[i].label);
        db.insert();
        gs.info("Created table: " + tables[i].name);
      } else {
        gs.info("Table already exists: " + tables[i].name);
      }
    }
  };

  this.createDemoGroup = function () {
    var gr = new GlideRecord("x_split_group");
    gr.addQuery("name", "Demo Trip");
    gr.query();
    if (gr.next()) {
      gs.info("Demo group already exists");
      return;
    }
    gr.initialize();
    gr.setValue("name", "Demo Trip");
    gr.setValue("description", "Demo group for testing");
    var sysId = gr.insert();
    var users = [];
    var userGr = new GlideRecord("sys_user");
    userGr.addActiveQuery();
    userGr.setLimit(3);
    userGr.orderBy("sys_id");
    userGr.query();
    while (userGr.next()) {
      users.push(userGr.getUniqueValue());
    }
    for (var i = 0; i < users.length; i++) {
      var member = new GlideRecord("x_split_group_member");
      member.initialize();
      member.setValue("group", sysId);
      member.setValue("user", users[i]);
      member.insert();
    }
    gs.info("Created demo group with " + users.length + " members");
  };
}
