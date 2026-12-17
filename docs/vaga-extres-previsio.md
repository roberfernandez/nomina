# Vaga: previsió de les quatre pagues extra · 17/12/2026

## Objectiu i estat

Preveure a Nòmina la repercussió posterior d'una jornada marcada VAGA LEGAL a Còmput. El descompte ordinari publicat amb la PR 12 es conserva: aquest canvi afegeix la previsió de les quatre pagues extra i el desglossament dins del mes i la paga corresponents. Candidata pendent de comprovació funcional expressa.

Base recuperable: `732a280836b1e10f341805c207b380612cd960b0`. Còmput productor compatible: `4fc634ae0aa395c1f6f3f806db5bc5dd95c139e7`. No requereix cap canvi del productor ni de les dades personals. Les PR i Actions conserven els commits i l'estat de publicació.

## Evidència i límits

El seguiment privat de rebuts històrics mostra les mateixes unitats de vaga en les quatre pagues extra i ajustos posteriors dels descomptes dins de blocs de retroactivitat. Es manté separat allò observat d'allò reconstruït; no es publiquen rebuts, identitats, calendaris ni imports personals.

La finestra anual reconstruïda inclou el mes nominal de la paga i els onze mesos previs. Per exemple, una vaga de novembre de 2026 afecta, com a previsió, desembre de 2026 i març/juny/setembre de 2027. Queda fora de desembre de 2027. La inclusió del mes de vaga a una paga del mateix mes i els talls exactes de liquidació continuen pendents d'una especificació interna de TMB. No es presenta aquesta finestra com una norma oficial publicada.

Tarifa reconstruïda per component: base mensual íntegra / (228 × 12), arrodonida a cèntims abans de multiplicar les unitats de vaga. A desembre, només salari base i antiguitat incorporen factor 1,3333 abans d'obtenir la tarifa. Prima Fija i Plus Especial no reben aquest factor. Es conserva la reconstrucció del divisor ordinari, no un divisor oficial certificat. La sensibilitat de cèntims i les futures tarifes s'han de contrastar amb els nous rebuts.

## Tarifes futures i dades personals

- 2026 reutilitza les bases ordinàries vigents de Nòmina, amb el tram corresponent al mes.
- 2027 és un escenari explícit de preus constants amb les bases de desembre de 2026. No s'omplen les taules ordinàries de 2027 ni es presenten aquests imports com tarifes confirmades. Exercicis posteriors continuen pendents.
- L'antiguitat s'obté de la data personal d'incorporació i dels trams abonables en el mes de la paga, també si un aniversari canvia el tram entre les quatre pagues.
- Les hores de vaga arriben del productor Còmput i ja reflecteixen el contracte. No hi ha un segon percentatge contractual ni una data de vaga general imposada a altres usuaris.
- Sense durada prevista o sense antiguitat coneguda no s'inventa un total. Un historial anual incomplet conserva la previsió de les vagues registrades, amb un avís de cobertura; els mesos absents no es converteixen en absència acreditada de vagues.

## Interfície i integració

El mes amb vaga mostra les quatre pagues previstes, els imports negatius i enllaços a cada paga, sense restar-los del mes d'origen. El detall explica les quatre tarifes i el criteri reconstruït. La paga extra i el mes nominal corresponent mostren les vagues d'origen i el descompte separat dels components íntegres. Les vistes no sumen aquest descompte una segona vegada.

Sense vaga o amb unitats zero resoltes, els blocs s'oculten. La retirada d'una vaga a Còmput es reflecteix en refrescar els fets: no es persisteixen constants ni descomptes a part del calendari. Les mitjanes de Turno Noche i Primes en Vacances no reben un descompte addicional: el seu propi historial ja pot reflectir les quantitats no generades. No es preveuen retroactivitats salarials desconegudes ni IRPF/net.

La càrrega anual agrupa els períodes per exercici: una consulta autenticada per any, després de validar compte i autorització, en lloc de repetir la descàrrega del mateix export dotze vegades. Conserva lectura sense escriptures, cap memòria persistent nova i cancel·lació quan canvia la sessió. Les respostes s'apliquen només a la generació vigent de la vista. Un any fallit no se substitueix amb dades d'un altre.

## Verificació

Proves sintètiques de les quatre finestres i del canvi d'any; tarifes/component i factor de Nadal; diferents contractes; absència de doble percentatge; antiguitats i aniversaris futurs; mesos incomplets; durades/tarifes desconegudes; deduplicació i desaparició al final de la finestra; ocultació de zeros; HTML real amb dates i etiquetes d'escenari; autorització del propietari, desconnexió i canvi de sessió durant la càrrega agrupada. Es manté el contracte de build i cau offline per a tots els mòduls.

El cas personal es comprova localment sense exportar-ne dades al repositori. L'encaix aritmètic no és confirmació de pagament futur. La validació funcional queda pendent que l'administrador comprovi les vistes i posteriorment els rebuts reals.

Verificació local amb Node 22: 128 proves, 127 superades i una integració opcional omesa perquè no hi ha el repositori productor adjacent; cap fallada. El build estàtic inclou el nou mòdul, el versiona a tot el graf i el registra al cau offline. La suite base tenia 121 proves, 120 superades i la mateixa integració opcional omesa.
