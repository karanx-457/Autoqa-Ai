const fs = require("fs");
const path = require("path");

const root = __dirname;

const templatePath = path.join(
    root,
    "opencode.template.json"
);

const configPath = path.join(
    root,
    "opencode.json"
);

const cliPath = path.join(
    root,
    "node_modules",
    "@playwright",
    "test",
    "cli.js"
);

if (!fs.existsSync(templatePath)) {
    console.error("Configuration template not found.");
    process.exit(1);
}

if (!fs.existsSync(cliPath)) {
    console.error("Playwright is not installed.");
    console.error("Run npm ci first.");
    process.exit(1);
}

const config = JSON.parse(
    fs.readFileSync(templatePath, "utf8")
);

const server =
    config.mcp?.servers?.["playwright-test"] ??
    config.mcp?.["playwright-test"];

if (!server) {
    console.error("Playwright MCP configuration not found.");
    process.exit(1);
}

const normalize = (value) =>
    value.replace(/\\/g, "/");

server.command = [
    normalize(process.execPath),
    normalize(cliPath),
    "run-test-mcp-server"
];

fs.writeFileSync(
    configPath,
    JSON.stringify(config, null, 2) + "\n",
    "utf8"
);

console.log("MCP configuration generated successfully!");
console.log("Node.js:", process.execPath);
console.log("Playwright:", cliPath);
console.log("Run: opencode mcp list");