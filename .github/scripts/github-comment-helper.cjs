const fs = require('fs');
const Mustache = require('mustache');

/**
 * Lit et parse un rapport JSON produit par un outil (Trivy, ViTest, npm audit/outdated...).
 * Retourne null (avec un message loggé) si le fichier est absent, vide ou invalide,
 * sans jamais lever d'exception : un rapport illisible ne doit pas bloquer les étapes suivantes.
 */
function readJsonReport(reportPath) {
    if (!fs.existsSync(reportPath)) {
        console.log(`${reportPath} non trouvé`);
        return null;
    }

    const raw = fs.readFileSync(reportPath, 'utf8');
    if (!raw || raw.trim() === '') {
        console.log(`${reportPath} est vide`);
        return null;
    }

    try {
        return JSON.parse(raw);
    } catch (err) {
        console.error(`Erreur de parsing JSON pour ${reportPath} :`, err.message);
        return null;
    }
}

/**
 * Aide à la gestion des commentaires GitHub sur les Pull Requests.
 * Permet d'éviter la duplication de code dans les scripts d'analyse.
 */
async function postComment({ github, context, templatePath, data, identifier, defaultTemplatePath }) {
    const finalTemplatePath = templatePath || defaultTemplatePath;
    
    if (!fs.existsSync(finalTemplatePath)) {
        console.error(`Template non trouvé : ${finalTemplatePath}`);
        return;
    }

    const template = fs.readFileSync(finalTemplatePath, 'utf8');
    const message = identifier + '\n' + Mustache.render(template, data);

    const { data: comments } = await github.rest.issues.listComments({
        owner: context.repo.owner,
        repo: context.repo.repo,
        issue_number: context.issue.number,
    });

    const commentToUpdate = comments.find(c => c.body.includes(identifier));

    if (commentToUpdate) {
        await github.rest.issues.updateComment({
            owner: context.repo.owner,
            repo: context.repo.repo,
            comment_id: commentToUpdate.id,
            body: message
        });
        console.log(`Commentaire mis à jour (${identifier})`);
    } else {
        await github.rest.issues.createComment({
            owner: context.repo.owner,
            repo: context.repo.repo,
            issue_number: context.issue.number,
            body: message
        });
        console.log(`Nouveau commentaire créé (${identifier})`);
    }
}

module.exports = postComment;
module.exports.readJsonReport = readJsonReport;
