# Descompte de vaga de jornada completa · 17/12/2026

## Decisió acordada

Incorporar la reconstrucció acceptada per l'administrador: hores del servei previst × 1,4, amb unitats arrodonides a dos decimals, multiplicades per la tarifa de cada component fix. El 40 % addicional s'interpreta com la proporció de descans setmanal. El contrast del rebut reprodueix les sis línies al cèntim; no és una fitxa interna de TMB ni acredita automàticament altres absències, extres o liquidacions.

La tarifa reconstruïda és el component mensual íntegre al 100 % / 228, arrodonit a cèntims abans de multiplicar. Aquest divisor reprodueix les sis tarifes observades de 2026. Es tracta d'una reconstrucció revisable, no d'un divisor oficial identificat. Les bases provenen de les regles ordinàries de Nòmina i l'antiguitat dels trams abonables de cada persona. El percentatge no es torna a aplicar: la durada del servei ja reflecteix la jornada contractual. Sense tarifa disponible per a l'any, antiguitat coneguda o hores acreditades no s'inventa un import.

## Funcionament

- Còmput exporta `activity.strike` amb la durada prevista individual; Nòmina no reconstrueix horaris ni dedueix hores de dies veïns.
- S'arrodoneixen les unitats de cada jornada; es sumen dins el mes i es calcula cada component en cèntims. L'agrupació de diverses jornades és el criteri de previsió, pendent d'un rebut amb diverses vagues.
- Bloc separat «Descompte per vaga» amb imports negatius i detall dels sis conceptes. Els fixos continuen íntegres, com al rebut. No es calcula net ni s'aplica IRPF en aquest bloc.
- No es resten de nou les variables ja excloses per Còmput. No s'anticipen ajustos de pagues extra. El tipus de situació actual representa jornada completa; els paros parcials necessiten dades específiques.
- Mesos sense vaga o amb vaga sobre descans resolt a zero: bloc ocult. Durades desconegudes, exports antics i calendaris incomplets conserven els avisos corresponents.
- Disponible per als comptes i perfils que aporten fets; cap condició per identitat ni per data personal.

## Comprovacions i estat

Proves sintètiques: percentatges 50/75/78,14/78,91/85/85,81/100; diferents durades; diverses dates; antiguitats diferents; canvi de tarifa gener–març/abril–desembre; dades absents, fora de rang, exports antics i exercicis sense tarifa. Prova del HTML real i integració opcional amb el productor Còmput.

El contrast personal s'executa privadament i no es copia al repositori. Candidata pendent de validació funcional expressa de l'administrador. Bases recuperables: Nòmina `b5fe8b1065df5739594e406b8fc6e78807969c56`, Còmput `bc9d37ea350fd846d2be76108386314cedf5a617`. Les PR i Actions conserven la publicació i la verificació.

La correcció anterior de visibilitat de zeros i la precisió nocturna ja han rebut confirmació funcional expressa de l'administrador a la conversa del 16/12/2026; aquesta confirmació no s'estén a la nova previsió de vaga.

Verificació local: 120 proves de Nòmina superades inclosa la integració real. La comprovació antiga d’igualtat textual entre motors de festius falla també a la base publicada perquè Còmput ja té l’atribució de diumenge a la vigília de final de mes; aquest treball no canvia cap motor de festius. Es manté aquesta diferència documentada i es comproven les regles de vaga per integració real. Build estàtic complet.
