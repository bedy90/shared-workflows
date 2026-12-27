const path = require('path');
const postComment = require('./github-comment-helper.cjs');
const { readJsonReport } = postComment;

module.exports = async ({ github, context, templatePath }) => {
    const report = readJsonReport('vitest-report.json');
    if (!report) {
        return;
    }

    const { numTotalTests, numPassedTests, numFailedTests, numPendingTests, testResults } = report;

    const data = {
        statusEmoji: numFailedTests > 0 ? '❌' : '✅',
        numPassedTests,
        numFailedTests,
        numPendingTests,
        numTotalTests,
        results: testResults.map(res => ({
            name: path.basename(res.name),
            status: res.status === 'passed' ? '✅' : '❌',
            passed: res.assertionResults.filter(a => a.status === 'passed').length,
            failed: res.assertionResults.filter(a => a.status === 'failed').length,
        }))
    };

    await postComment({
        github,
        context,
        templatePath,
        data,
        identifier: '<!-- vitest-comment -->',
        defaultTemplatePath: '.github/template/vitest.md'
    });
};
