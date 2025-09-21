// generate.js
const fs = require('fs');
const path = require('path');
const axios = require('axios');

// ===== Jira Configuration =====
const JIRA_BASE_URL =  yourJiraBaseURL//"https://k849s302n-148g-hbvfaie23rjk.atlassian.net";
const JIRA_EMAIL =process.env.JIRA_EMAIL// "hariniharini84878@gmail.com"; // replace with your Jira account email
const JIRA_API_TOKEN = process.env.JIRA_API_TOKEN//"ATATT3xFfGF0SPm-5SZEpF-Ljo8mnY1ZcaGcIiUQkEhCDeTaGq4Xibg5wNpyJW_yla7-dUy2GJL0P8kEDbTFuV8lx6lE_-deVVADsn04YTK-Ea6WzWyvV2EFIl46ZrVePQLEzMvI9Lnm4wU7gSpBX-UzhrMbjw7h84oBtFUuijQuazTYHM4lT0A=7045D7F6";    // replace with the API token you generated
const JIRA_PROJECT_KEY = "SCRUM";           // your Project Key

       // your Project Key

// Function to simulate AI-generated test cases
function generateTestCases(requirement) {
  // Load mock generated test cases
  const mockTests = JSON.parse(fs.readFileSync(path.join(__dirname, 'sample_generated.json'), 'utf8'));
  
  // Try to find a mock test that matches this requirement
  const matched = mockTests.filter(tc => tc.traceability.requirement_id === requirement.id);

  if (matched.length > 0) {
    return matched;
  } else {
    // If no mock exists, create a simple auto-generated test case
    return [{
      id: `TC-${requirement.id}-AUTO`,
      title: `Auto-generated test for ${requirement.id}`,
      preconditions: ["System available"],
      steps: [`Execute requirement: ${requirement.text}`],
      expected_result: ["System behaves per requirement"],
      test_type: ["functional"],
      traceability: { requirement_id: requirement.id, standard_mapping: [], risk_level: "medium" },
      privacy_flag: "UNKNOWN",
      notes: "Auto fallback TC"
    }];
  }
}

// Push test case to Jira (with Atlassian Document Format)
async function pushTestCaseToJira(testCase) {
  const data = {
    fields: {
      project: { key: JIRA_PROJECT_KEY },
      summary: testCase.title,
      description: {
        type: "doc",
        version: 1,
        content: [
          {
            type: "paragraph",
            content: [
              { type: "text", text: `Preconditions: ${testCase.preconditions.join(', ')}` }
            ]
          },
          {
            type: "paragraph",
            content: [
              { type: "text", text: `Steps: ${testCase.steps.join(' -> ')}` }
            ]
          },
          {
            type: "paragraph",
            content: [
              { type: "text", text: `Expected Result: ${testCase.expected_result.join(', ')}` }
            ]
          }
        ]
      },
      issuetype: { name: "Task" }  // Use "Task" or "Test" depending on Jira setup
    }
  };

  try {
    const response = await axios.post(`${JIRA_BASE_URL}/rest/api/3/issue`, data, {
      auth: {
        username: JIRA_EMAIL,
        password: JIRA_API_TOKEN
      },
      headers: { "Accept": "application/json", "Content-Type": "application/json" }
    });
    console.log(`Created Jira issue: ${response.data.key}`);
  } catch (err) {
    console.error("Error creating Jira issue:", err.response ? err.response.data : err.message);
  }
}

// Main function
async function main() {
  const requirements = JSON.parse(fs.readFileSync('requirements.json', 'utf8'));
  let allTests = [];

  // Generate test cases
  requirements.forEach(req => {
    console.log(`Generating test case for ${req.id}...`);
    const tests = generateTestCases(req);
    allTests = allTests.concat(tests);
  });

  // Write output file
  fs.writeFileSync('generated_tests.json', JSON.stringify(allTests, null, 2));
  console.log(`Generated ${allTests.length} test cases in generated_tests.json`);

  // Push each test case to Jira
  for (let tc of allTests) {
    console.log(`Pushing test case ${tc.id} to Jira...`);
    await pushTestCaseToJira(tc);
  }
}

// Run the script
main();
