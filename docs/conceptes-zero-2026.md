# Conceptes amb zero unitats · 16/12/2026

## Comportament acordat

Les fitxes de nòmina i els comptadors retributius del resum ometen els conceptes amb zero unitats resoltes. No hi ha selector ni botó per tornar a mostrar-los. La regla és comuna a tots els comptes, mesos, percentatges i períodes que utilitzen aquestes vistes, també pagues extra i variables a mes vençut. El Diccionari conserva totes les explicacions.

`hideZeroConcept` és el criteri compartit de presentació: respecta les exclusions existents i només oculta unitats zero quan l'estat és complet, sense dates pendents ni absents. Els conceptes sense unitats laborals s'oculten si el seu import resolt és zero. Un subtotal zero amb informació pendent continua visible; tenir unitats positives i faltar tarifa/base també continua visible, encara que l'import conegut sigui zero. No es canvien imports, percentatges ni unitats del productor.

`P.Festivo Oficial E` retorna zero dies quan el mes està complet, les situacions són conegudes i no hi ha cap modalitat E confirmada. Ja no presenta aquesta absència com «Falten dades». Les modalitats E positives conserven la tarifa íntegra; la proporcional es manté separada. Un mes incomplet o una situació pendent continua pendent.

## Comprovacions

- Proves sintètiques dels dotze mesos de 2024–2026 i percentatges 50, 75, 85,81 i 100: zero resolt, absència de tarifa, Dia Especial i Primes en Vacances.
- Es conserven visibles: dades absents, mesos incomplets, subtotal zero parcial, modalitats positives i vacances amb dies però sense base econòmica.
- Prova de la funció real de renderització: les fitxes i el resum oculten zeros; les fitxes pendents i els imports positius continuen presents.
- Suite completa: 115 proves, 114 superades, una integració opcional omesa, cap fallada. Construcció estàtica completada.

Estat: candidata amb comprovacions automàtiques superades; pendent de confirmació funcional expressa de l'administrador. La PR i les execucions de GitHub conserven l'estat de publicació. No s'incorporen calendaris, rebuts, identitats ni dades personals al repositori.
