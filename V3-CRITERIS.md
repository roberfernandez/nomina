# Nòmina V3 · criteris econòmics

Revisió longitudinal: 107 documents (80 ordinaris i 27 extres), 84 denominacions. Contrast principal: treball desembre 2025–juliol 2026 amb rebuts ordinaris gener–agost 2026. Els documents i les comparacions personals no es distribueixen amb l’aplicació.

## Decisió operativa

- La sèrie a mes vençut no acredita una equivalència estable entre Plus Festiu, Plus Festivo Oficial i P.Festivo Trabajado E. Es mantenen separats i sense import automàtic. No s’expandeix la lletra E sense font.
- Plus Especial és fix; Plus día Especial és variable. Les dates especials treballades no proven per si soles totes les condicions de pagament del segon.
- Hora Nona conserva les unitats resoltes per Cómputo i la tarifa documentada de 2026. Les discrepàncies d’imputació històrica no es corregeixen alterant les unitats.
- Nocturnitat conserva les unitats abonables de Còmput, incloses les hores diàries ja arrodonides del productor. La revisió del 16/12/2026 separa tarifa de càlcul i preu imprès; aplica 2,8358 €/h com a reconstrucció revisable de la tarifa impresa de 2,84 €/h. Vegeu `docs/nocturnitat-precision-2026.md` per abast, proves i estat de candidata. No és una tarifa interna oficial acreditada.
- Plus Convenio: comptador disponible, però equivalències, puntualitat i reduccions no resoltes per a tots els contractes. Pendent econòmic.
- Salario Base, Prima Fija i Plus Especial: bases explícites en extres contrastades amb ordinaris; estimació proporcional del component íntegre. Les regularitzacions prèvies a «Total Retroactividad» no incrementen la base ordinària.
- Cto. Atención Cliente i Pr. Polivalencia AAC mantenen les bases documentades. Antigüedad necessita la base individual; no s’infereix del percentatge.
- Gratificación Vacaciones i Primas en Vacaciones són diferents. Ayuda Escolar requereix elegibilitat; no es pressuposa una prestació universal.

## Períodes

Els variables del treball d’un mes s’associen a la liquidació del següent com a previsió a mes vençut. La imputació exacta dels casos històrics discrepants continua oberta. Els fixos s’avaluen al mes de nòmina. Tots els mesos mostren els fets del mes complet rebuts de Còmput, també el mes actual i els futurs, identificats com a previsió; les dades absents no es converteixen en zero. Un mes finalitzat no implica un export complet.

Extres: cinc conceptes estables (Salario Base, Antigüedad, Prima Fija, Plus Especial, Turno Noche), cadascun amb context trimestral. Les 20 etiquetes trimestrals es conserven com a àlies. Les 34 denominacions històriques que comencen per «Dto» no es mostren com a conceptes independents: es preserven en el catàleg de fonts per contrastar els rebuts, però el Diccionari només presenta una guia informativa «Descomptes de nòmina», sense fórmula ni divisor universal. En total hi ha 36 fitxes visibles derivades de 84 denominacions històriques i la guia general. Les bases no documentades de desembre 2026 i els ajustos de meritació queden pendents. No es pressuposa que el percentatge actual expliqui una liquidació amb ajustos històrics.

Endarreriments i regularitzacions van separats, sense suma automàtica ni retard generalitzat deduït d’un ajust individual.

## Dades i límits

Única font laboral: export versionat de Cómputo recuperat amb la sessió i autorització existents. No es llegeixen calendaris, no es copia el motor laboral i no s’importen PDF en execució. Es mostra el subtotal conegut si falten dies, sense presentar-lo com a total definitiu. No es calcula el net de nòmina. Les regles numèriques estan limitades a 2026.


## Hora Nona · criteri confirmat el 15/12/2026

La fitxa I-53 d’Intranet TMB, «Conceptes salarials (Metro) → Prima Hora Nona»,
aportada i localitzada per l’administrador i confirmada en la resposta
d’Administració de Personal, substitueix la reserva anterior sobre els dies
elegibles. Retribueix el tram 8a–9a hora del personal en actiu d’explotació
adscrit a còmput en divendres, dissabtes, diumenges o festius oficials.
La vigília entre setmana o un Non Stop no hi donen dret per si sols.

Còmput és l’únic productor d’unitats: aplica la data de la jornada i el festiu
oficial, el límit d’una hora i conserva el seu criteri existent de quarts
iniciats. La fitxa diu fraccions d’1/4 h però no resol el sentit de
l’arrodoniment dels residus. Nòmina no hi aplica un segon arrodoniment ni el
percentatge contractual.

La fitxa estableix el mateix mes de meritació i de nòmina, en les 12
mensualitats ordinàries. Hora Nona passa a `timing: same`; aquesta excepció
substitueix el desfasament anterior només per aquest concepte. Es retiren
els textos que encara qualificaven la condició de divendres–diumenge com
una hipòtesi. La fitxa del Diccionari enllaça I-53; no es publica la captura,
el correu, cap rebut ni dada personal. La tarifa de 2026 no canvia.

El canvi de Còmput regenera els exports en obrir i sincronitzar el calendari.
Nòmina continua llegint les unitats conegudes/pending del productor, sense
copiar el motor laboral ni alterar valoracions SAP. Estat: candidata fins a
la comprovació funcional expressa de l’administrador.

Verificació local: 103 proves autònomes superades, una integració opcional
omesa i build complet. La integració amb el productor real de Còmput passa
quan els dos repositoris són presents. La comprovació addicional de paritat
textual dels motors de festius falla també a la base `a988637`: els fitxers
comparats no es modifiquen aquí. El resultat de CI i desplegament es registra
a la PR; no equival a validació funcional de l’usuari.

### Publicació de la revisió I-53

La PR #8 integra el criteri i supera CI. El primer desplegament de Pages
(49663416988) no trobava el paquet acabat de pujar; el reintent, amb tots dos
paquets ja indexats, trobava dos `github-pages` homònims i no podia triar.
El paquet correcte existia i les proves/build havien passat en tots dos intents.

La correcció del workflow separa construcció i desplegament. Cada construcció
publica un paquet identificat per execució i intent, i lliura aquest nom com
a sortida del job. El desplegament usa exactament aquesta sortida: reintentar
només el desplegament conserva la referència de la construcció correcta i
reexecutar la construcció produeix un nom nou. No cal eliminar cap artefacte.
S’utilitzen els inputs oficials `name` d’upload-pages-artifact v3 i
`artifact_name` de deploy-pages v4, amb els mateixos permisos de Pages.
La PR de publicació registra la verificació del contingut servit.
