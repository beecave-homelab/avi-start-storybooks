# de maan in de pan

De genummerde blokken in story.txt leveren de leestekst. De prenten staan in src/js/scenes.js. De posities van de woordlabels volgen de prenten via src/js/pages.js. Tik op de pan, de mok of de weerspiegeling om het water te laten rimpelen.

De opnamen voor losse woorden komen uit de bestaande boekenkast. Voor de overige woorden en doorlopend voorlezen is een Nederlandse systeemstem nodig. Naam en ontdekkingen worden per boek lokaal opgeslagen.

Bouw het boek met `node build.js`. De opdracht controleert de woorden en maakt index.html en cover.svg.

Het aantal bladzijden staat in `publish.json`. Gebruik `## 1` of `## bladzijde 1` als kop en laat een regel leeg tussen bladzijden. Regels die met `#` beginnen zijn notities.

`tools/shot.sh` snijdt met `sips` de opname bij tot het gevraagde formaat. Zonder `sips` blijft de extra vensterhoogte van 87 pixels staan. Controleer dan de afmetingen voordat je het beeld deelt.
