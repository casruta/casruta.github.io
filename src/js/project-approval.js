// The example on each branch links to its evidence in the article.
const anchors = ["kincardine", "energy-east", "grassy-mountain", "northern-gateway", "trans-mountain"];

const english = {
  title: "How does a major project get approved?",
  note: "The steps vary by project. Federal and provincial reviews can overlap.",
  steps: [
    ["Application", "The developer submits plans for the site, the work and its likely effects.",
      "Withdrawal", "Ontario Power Generation withdrew after the Saugeen Ojibway Nation voted no.", "Kincardine"],
    ["Review and consultation", "Groups can submit evidence and objections. Governments consult Indigenous peoples when required.",
      "New hearing", "After objections over possible bias, a new panel restarted the hearing.", "Energy East"],
    ["Decision", "A regulator, ministers or Cabinet decide whether to approve the plan and on what terms.",
      "Refusal", "Alberta’s regulator denied the mine applications over risks to water and fish.", "Grassy Mountain"],
    ["After approval", "The developer needs financing and any remaining permits. It must meet the conditions of approval.",
      "Court challenge", "A court set aside approval for inadequate consultation. Cabinet then rejected the pipeline.", "Northern Gateway"],
    ["Construction and operation", "The developer builds the project and may need a final permit to start operations.",
      "New approval", "After a new review and further consultation, Ottawa approved the expansion. It opened in 2024.", "Trans Mountain"],
  ],
};

const french = {
  title: "Comment un grand projet est-il approuvé ?",
  note: "Les étapes varient selon le projet. Les examens fédéral et provincial peuvent se dérouler en parallèle.",
  steps: [
    ["Demande", "Le promoteur décrit ce qu’il veut construire, le lieu choisi et les effets prévus.",
      "Retrait", "Ontario Power Generation a retiré sa demande après le vote négatif de la Nation ojibwée de Saugeen.", "Kincardine"],
    ["Examen et consultation", "Les groupes peuvent présenter des preuves et des objections. Les gouvernements consultent les peuples autochtones lorsqu’ils y sont tenus.",
      "Nouvelle audience", "Après des objections sur l’impartialité du comité, un autre a repris l’audience.", "Énergie Est"],
    ["Décision", "Un organisme de réglementation, des ministres ou le Cabinet peuvent refuser le projet ou l’approuver sous conditions.",
      "Refus", "L’organisme de réglementation de l’Alberta a refusé les demandes en raison des risques pour l’eau et les poissons.", "Grassy Mountain"],
    ["Après l’approbation", "Le promoteur doit respecter les conditions, obtenir les autres permis et assurer le financement.",
      "Recours judiciaire", "La cour a annulé l’approbation pour consultation insuffisante. Le Cabinet a ensuite rejeté l’oléoduc.", "Northern Gateway"],
    ["Construction et exploitation", "Le promoteur construit les installations et obtient les autorisations encore nécessaires à leur exploitation.",
      "Nouvelle approbation", "Après un nouvel examen et des consultations, Ottawa a approuvé l’agrandissement. La mise en service a eu lieu en 2024.", "Trans Mountain"],
  ],
};

export function markProjectCases(tokens, isFrench) {
  // The case openings have a bold lead and link to the proposed work.
  const { steps } = isFrench ? french : english;
  const marked = new Set();
  for (const [i, token] of tokens.entries()) {
    if (token.type !== "paragraph_open") continue;
    const inline = tokens[i+1];
    if (!inline.content.startsWith("**") || !inline.content.includes("](https://")) continue;
    const lead = inline.content.split("**")[1];
    const index = steps.findIndex(step => lead.includes(step[4]));
    if (index < 0 || marked.has(index)) continue;
    token.attrSet("id", anchors[index]);
    marked.add(index);
  }
}

export function projectApproval(isFrench) {
  const { title, note, steps } = isFrench ? french : english;
  const items = steps.map(([stage, description, outcome, example, project], i) =>
    `<li>
      <div class="approval-stage"><strong>${stage}</strong>${description}</div>
      <div class="approval-example"><strong>${outcome} · <a href="#${anchors[i]}">${project}</a></strong>${example}</div>
    </li>`);
  return `<figure class="approval-flow" aria-labelledby="approval-title">
    <figcaption><strong id="approval-title">${title}</strong>${note}</figcaption>
    <ol role="list">${items.join("\n")}</ol>
  </figure>\n`;
}
