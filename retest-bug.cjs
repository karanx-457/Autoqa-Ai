const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { randomUUID, createHash } = require("crypto");

const root = __dirname;
const reportFile = process.argv[2];

function hashFile(file) {
    return createHash("sha256")
        .update(fs.readFileSync(file))
        .digest("hex");
}

try {
    if (!reportFile) {
        throw new Error("Please provide a bug report JSON file.");
    }

    const bug = JSON.parse(
        fs.readFileSync(path.resolve(root, reportFile), "utf8")
    );

    if (!bug.bugId || !bug.testFile ||
        bug.baseline?.status !== "FAILED") {
        throw new Error("Invalid bug report.");
    }

    const target = fs.realpathSync(
        path.resolve(root, bug.testFile)
    );

    const relative = path.relative(
        fs.realpathSync(path.join(root, "tests")),
        target
    );

    if (
        relative === ".." ||
        relative.startsWith(".." + path.sep) ||
        path.isAbsolute(relative) ||
        !relative.endsWith(".spec.ts") ||
        !fs.statSync(target).isFile()
    ) {
        throw new Error("Invalid test file.");
    }

    const beforeHash = hashFile(target);

    if (
        bug.baseline.testSha256 &&
        bug.baseline.testSha256.toLowerCase() !== beforeHash
    ) {
        throw new Error("Original test has been modified.");
    }

    const outputDir = path.join(
        root,
        "retest-results",
        "integration-" + randomUUID()
    );

    fs.mkdirSync(outputDir, { recursive: true });

    const resultFile = path.join(
        outputDir,
        "engine-result.json"
    );

    console.log("Processing bug:", bug.bugId);
    console.log("Bug title:", bug.title);

    const execution = spawnSync(
        process.execPath,
        [
            path.join(root, "retest-agent.cjs"),
            bug.testFile
        ],
        {
            cwd: root,
            stdio: "inherit",
            shell: false,
            env: {
                ...process.env,
                RETEST_RESULT_FILE: resultFile
            }
        }
    );

    if (execution.error || !fs.existsSync(resultFile)) {
        throw new Error("Retest engine did not return a result.");
    }

    const result = JSON.parse(
        fs.readFileSync(resultFile, "utf8")
    );

    const unchanged = beforeHash === hashFile(target);

    let verdict = "NEEDS_REVIEW";

    if (unchanged && result.status === "PASSED") {
        verdict = "RETEST_PASSED";
    } else if (unchanged && result.status === "FAILED") {
        verdict = "RETEST_FAILED";
    }
    const regressionResults = [];

let regressionStatus = "NOT_RUN";

const regressionTests = bug.regressionTests ?? [];

if (
    !Array.isArray(regressionTests) ||
    regressionTests.length > 10 ||
    regressionTests.some(file => typeof file !== "string")
) {
    throw new Error("Invalid regression test list.");
}

if (
    verdict === "RETEST_PASSED" &&
    regressionTests.length > 0
) {

    console.log("\nStarting regression testing...");

    for (const [index, file] of regressionTests.entries()) {

        const regressionFile = path.join(
            outputDir,
            `regression-${index + 1}.json`
        );

        const regressionExecution = spawnSync(
            process.execPath,
            [
                path.join(root, "retest-agent.cjs"),
                file
            ],
            {
                cwd: root,
                stdio: "inherit",
                shell: false,
                env: {
                    ...process.env,
                    RETEST_RESULT_FILE: regressionFile
                }
            }
        );

        if (
            !regressionExecution.error &&
            fs.existsSync(regressionFile)
        ) {
            regressionResults.push(
                JSON.parse(
                    fs.readFileSync(regressionFile, "utf8")
                )
            );
        } else {
            regressionResults.push({
                testFile: file,
                status: "INCONCLUSIVE"
            });
        }
    }

    if (regressionResults.every(
        result => result.status === "PASSED"
    )) {
        regressionStatus = "PASSED";
    } else if (regressionResults.some(
        result => result.status === "FAILED"
    )) {
        regressionStatus = "FAILED";
    } else {
        regressionStatus = "NEEDS_REVIEW";
    }
}

let overallVerdict = "NEEDS_REVIEW";

if (verdict === "RETEST_FAILED") {
    overallVerdict = "BUG_STILL_PRESENT";
} else if (
    verdict === "RETEST_PASSED" &&
    regressionStatus === "PASSED"
) {
    overallVerdict = "READY_FOR_REVIEW";
} else if (regressionStatus === "FAILED") {
    overallVerdict = "REGRESSION_DETECTED";
}
    const finalReport = {
        regressionStatus,
        regressionResults,
        overallVerdict,
        bugId: bug.bugId,
        title: bug.title,
        fixRef: bug.fixRef,
        previousStatus: bug.baseline.status,
        retestStatus: result.status,
        verdict,
        testUnchangedDuringRetest: unchanged,
        baselineHashAvailable: Boolean(
            bug.baseline.testSha256
        ),
        passed: result.passed,
        failed: result.failed,
        evidence: result.reportPath,
        testedAt: new Date().toISOString()
    };

    fs.writeFileSync(
        path.join(outputDir, "verification.json"),
        JSON.stringify(finalReport, null, 2)
    );

    console.log("\nBug Retesting Verification:");
    console.log(JSON.stringify(finalReport, null, 2));

    process.exitCode =
    overallVerdict === "READY_FOR_REVIEW" ? 0 : 1;

} catch (error) {
    console.error("Retesting error:", error.message);
    process.exitCode = 1;
}