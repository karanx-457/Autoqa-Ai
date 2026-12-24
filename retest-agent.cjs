const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { randomUUID } = require("crypto");

const root = __dirname;
const testFile = process.argv[2];

if (!testFile) {
    console.error("Please provide a test file.");
    process.exit(1);
}

const target = path.resolve(root, testFile);
const testsDir = path.join(root, "tests");

if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    console.error("Test file not found.");
    process.exit(1);
}

const relative = path.relative(
    fs.realpathSync(testsDir),
    fs.realpathSync(target)
);

if (
    relative === ".." ||
    relative.startsWith(".." + path.sep) ||
    path.isAbsolute(relative) ||
    !relative.endsWith(".spec.ts")
) {
    console.error("Invalid test file.");
    process.exit(1);
}

const cli = path.join(
    root,
    "node_modules",
    "@playwright",
    "test",
    "cli.js"
);

if (!fs.existsSync(cli)) {
    console.error("Run npm ci first.");
    process.exit(1);
}

const runId = randomUUID();

const outputDir = path.join(
    root,
    "retest-results",
    runId
);

fs.mkdirSync(outputDir, { recursive: true });

const reportPath = path.join(outputDir, "report.json");

console.log("Starting automated retesting...");
console.log("Test file:", testFile);

const pattern =
    "(?:^|[\\\\/])" +
    ["tests", ...relative.split(path.sep)]
        .map(s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("[\\\\/]") +
    "$";

const result = spawnSync(process.execPath, [
    cli,
    "test",
    pattern,
    "--workers=1",
    "--timeout=60000",
    "--repeat-each=2",
    "--retries=0",
    "--reporter=list,json",
    "--trace=retain-on-failure",
    "--output=" + path.join(outputDir, "artifacts")
], {
    cwd: root,
    stdio: "inherit",
    shell: false,
    env: {
        ...process.env,
        PLAYWRIGHT_JSON_OUTPUT_FILE: reportPath
    }
});

let report = null;

if (fs.existsSync(reportPath)) {
    try {
        report = JSON.parse(fs.readFileSync(reportPath, "utf8"));
    } catch {
        console.error("Unable to read test report.");
    }
}

const stats = report?.stats;
let status = "INCONCLUSIVE";

if (stats && !result.error && !report.errors?.length) {
    const networkError =
        /ERR_INTERNET_DISCONNECTED|ERR_NETWORK_CHANGED|ERR_NAME_NOT_RESOLVED|ERR_CONNECTION_REFUSED|ERR_CONNECTION_RESET/.test(
            JSON.stringify(report)
        );

    if (stats.unexpected > 0 && networkError) {
        status = "INCONCLUSIVE";
    } else if (stats.flaky > 0 ||
        (stats.expected > 0 && stats.unexpected > 0)) {
        status = "UNSTABLE";
    } else if (stats.unexpected > 0) {
        status = "FAILED";
    } else if (
        result.status === 0 &&
        stats.expected >= 2 &&
        stats.skipped === 0
    ) {
        status = "PASSED";
    }
}

const summary = {
    runId,
    testFile,
    status,
    passed: stats?.expected ?? 0,
    failed: stats?.unexpected ?? 0,
    skipped: stats?.skipped ?? 0,
    testedAt: new Date().toISOString(),
    reportPath: fs.existsSync(reportPath)
        ? path.relative(root, reportPath)
        : null
};

fs.writeFileSync(
    path.join(outputDir, "result.json"),
    JSON.stringify(summary, null, 2)
);

console.log("\nRetesting Result:");
console.log(JSON.stringify(summary, null, 2));
if (process.env.RETEST_RESULT_FILE) {
    fs.writeFileSync(
        process.env.RETEST_RESULT_FILE,
        JSON.stringify(summary, null, 2)
    );
}
process.exitCode = status === "PASSED" ? 0 : 1;