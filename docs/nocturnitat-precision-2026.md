# Nocturnitat: precisió de la tarifa · 16/12/2026

Estat: **candidata de desenvolupament**, pendent de validació funcional expressa
de Róber. La versió anterior continua recuperable des del commit
`cc2bbe3c4fbca99155198a4a5a81315344d8a5c6`.

## Problema i decisió

La previsió multiplicava les hores abonables de Còmput pel preu imprès de
2,84 €/h com si fos una tarifa exacta. La presentació i el càlcul compartien
aquell valor de dos decimals, tot i que el detall ja advertia de la possible
precisió interna no visible al rebut.

Per indicació de l’administrador s’aplica **2,8358 €/h** com a tarifa de càlcul
reconstruïda associada al preu imprès de 2,84 €/h. Es conserva la precisió en
la multiplicació i només es presenta l’import monetari final en cèntims.
No s’ajusta cada import a un rebut, no es modifica el temps de Còmput i no
es torna a aplicar el percentatge contractual. És una regla comuna de tarifa,
no una excepció associada a un compte.

La reconstrucció reprodueix el contrast plantejat a la conversa. **Aquest
encaix no identifica una tarifa interna única ni prova quants decimals usa
TMB**: tant les hores com l’import del rebut tenen precisió de presentació.
Els quatre decimals són una decisió operativa revisable, no una tarifa
oficial publicada. L’app conserva `rateStatus: reconstructed`, el preu imprès
i aquesta qualificació al detall i al Diccionari.

## Abast

- Ordinària: abril–desembre 2026, dins la finestra existent de 2,84 €/h.
- Gener–març 2026 conserva 2,79 €/h; no s’hi dedueixen decimals per analogia.
- La reconstrucció de la mitjana d’extres reutilitza la mateixa tarifa amb
  precisió en la revaloració de 2026 ja existent. No s’amplien les finestres
  ni es modifica la prioritat de l’historial real d’imports percebuts.
- 2025 conserva les dues tarifes anteriors de la reconstrucció d’extres.
  2027 i altres exercicis sense tarifa continuen pendents.
- Les hores diàries ja arrodonides de Còmput es conserven; els exports antics
  de minuts mantenen la seva conversió. No s’arrodoneixen imports diaris ni
  productes intermedis en reconstruir una mitjana.

## Implementació i continuïtat

`src/payroll-rates.js` és l’única definició de la tarifa nocturna usada per
Nòmina V3. Les regles ordinàries i la reconstrucció d’extres la reutilitzen.
La fórmula de la fitxa i el Diccionari mostren els decimals de càlcul; els
totals continuen en cèntims. El build i el service worker incorporen i
versionen el mòdul nou per evitar barrejar regles de desplegaments diferents.

Els tests afegits utilitzen dades sintètiques. No es publica cap rebut,
captura, credencial, historial personal ni import individual del contrast.

## Verificació i següents passos

Base abans del canvi: 103 proves superades i una integració opcional omesa
per absència del repositori productor de Còmput. El build es comprova també
dins la prova de versionat de tots els imports transitives.

La candidata supera 110 proves autònomes, amb la mateixa integració opcional
omesa que a la base, i el build estàtic complet. Les set proves noves cobreixen
precisió, límits temporals, absència de doble percentatge, hores arrodonides
i minuts antics, zero/pending/subtotal, revaloració d’extres i presentació.
La reproducció privada del contrast demanat passa amb el motor real de
Nòmina, sense publicar les unitats o l’import personal. CI i referència de
revisió es registren a la PR. L’encaix local del contrast no és validació
funcional de l’usuari ni una confirmació documental de la tarifa interna.

En reprendre: revisar aquesta nota, l’estat de la PR i el commit de la branca
`fix/nocturnitat-precision-2026`; comprovar si hi ha nous contrastos i si
l’administrador ha validat el comportament. Si un altre rebut del mateix
període no encaixa, investigar la precisió, la data d’efecte i les
regularitzacions abans de canviar hores o crear imports forçats.
