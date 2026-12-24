# AutoQA AI

AI-powered Playwright Test Generator Agent developed for Hackathon PS3 — Autonomous Software Testing and Bug Detection.

## Overview

AutoQA AI uses Playwright Test Agents and OpenCode to explore websites, generate test plans, create automated test scripts, and execute browser tests.

## Features

- AI-powered website exploration
- Automatic test plan generation
- Automatic Playwright TypeScript test generation
- Positive, negative, and edge-case testing
- Browser automation using Playwright MCP
- Automated test execution
- HTML test reports
- Portable MCP configuration
- Support for multiple AI providers through OpenCode

## Technology Stack

- Node.js
- TypeScript
- Playwright Test
- Playwright MCP
- OpenCode
- DeepSeek and other compatible AI models
- Git and GitHub

## Architecture

Target Website
↓
Playwright MCP
↓
Planner Agent
↓
Test Plan
↓
Generator Agent
↓
Automated Test Scripts
↓
Playwright Test Execution
↓
HTML Test Report

## Installation (Windows)

### 1. Clone the repository

```powershell
git clone https://github.com/karanx-457/Autoqa-Ai.git
cd Autoqa-Ai
```

### 2. Install dependencies

Ensure Node.js and Git are installed.

```powershell
npm.cmd ci
npx.cmd playwright install chromium
```

### 3. Install OpenCode

```powershell
npm.cmd install -g @opencode/cli
```

### 4. Generate portable MCP configuration

```powershell
node setup-mcp.cjs
```

### 5. Verify MCP connection

```powershell
opencode mcp list
```

### 6. Start the AI agent

```powershell
opencode
```

Select an available AI model using `/models`.
Connect your own provider credentials using `/connect` if required.

## Example Prompt

Explore the target website using the Playwright Planner Agent.
Generate a detailed test plan and use the Generator Agent to create
automated TypeScript tests covering positive, negative, and edge cases.

## Run Automated Tests

```powershell
npx.cmd playwright test --workers=1 --timeout=60000 --reporter=list,html
```

## View Test Report

```powershell
npx.cmd playwright show-report
```

## Verified Results

Target: Playwright TodoMVC Demo

- Total tests executed: 45 (including one seed test)
- Passed: 45
- Failed: 0
- Pass rate: 100%
- Recorded execution time: approximately 66 seconds

These results apply to the recorded test run and do not guarantee
complete website coverage or absence of bugs.

## Project Structure

```text
Autoqa-Ai/
├── .opencode/
├── specs/
├── tests/
├── setup-mcp.cjs
├── opencode.template.json
├── package.json
├── package-lock.json
├── seed.spec.ts
├── .gitignore
└── README.md
```

## Security

- API keys must not be committed to GitHub.
- Machine-specific configuration is generated locally.
- Test only applications you own or are authorized to test.
- Generated tests should be reviewed before execution.

## Current Scope

This project is an OpenCode-based Playwright Test Agent module
intended for integration into the larger hackathon project.

Standalone backend API integration, dedicated bug classification,
and dashboard features are outside the current module's scope.

## Acknowledgements

Built using Microsoft's open-source Playwright Test Agents,
Playwright MCP, and OpenCode.

## AI Retesting and Regression Agent

The Retesting Agent accepts a structured bug report and
automatically executes the relevant Playwright tests to
verify whether a reported bug has been resolved.

### Features

- Bug report JSON input
- Targeted automated retesting
- Repeated test execution
- Unstable test outcome detection
- Regression testing
- Test integrity verification during retesting
- JSON verification reports
- Failure trace collection
- AI-powered orchestration through OpenCode

### Run the Retesting Engine

```powershell
node retest-agent.cjs tests/retest-counter.spec.ts
```

### Run the Complete Verification Workflow

```powershell
node retest-bug.cjs bug-report.json
```

### Run the AI Retesting Agent

Start OpenCode and enter:

Use the retesting-agent subagent to verify bug-report.json.

### Verified Demo Results

Bug ID: BUG-001

Before fix:

- Expected counter value: 1
- Actual counter value: 2
- Tests passed: 0/2

After fix:

- Targeted retest: PASSED
- Tests passed: 2/2
- Selected regression tests: PASSED
- Overall verdict: READY_FOR_REVIEW

### Important Limitations

The sample bug report references a local demonstration run.
Original baseline hash verification is not available for that run.

Generated reports and traces are stored locally inside
retest-results/ and are excluded from Git.

Integration with the team's external Bug Reporting Agent and
backend must be verified using its actual JSON schema.
