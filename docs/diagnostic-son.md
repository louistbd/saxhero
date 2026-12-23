# Le son du sax

Le premier son a déplu : « il est horrible ». Il a été remplacé. **Personne n'a encore jugé le nouveau à l'oreille** ;
voici seulement ce qui se mesure (une note sur deux, rendue par le vrai moteur).

| Mesure | Avant (alto, 64 kbit/s) | Maintenant (ténor doux) |
| --- | --- | --- |
| Part de 2,5–6 kHz, là où un son agresse | −10,0 dB, −2,8 dB au pire | −23,8 dB, −12,8 dB au pire |
| Centre du timbre | 1 909 Hz | 1 072 Hz |
| Sonie d'une note à l'autre | 2,6 dB d'écart | 4,6 dB, dont 2,4 dB voulus (l'aigu se joue moins fort) |
| Fausse note pendant un morceau | aussi forte et claire qu'une bonne | plus faible et sourde (−26 à −57 dB dans cette zone) |

L'ancien son avait une hauteur et un volume presque immobiles, un vibrato régulier dès 0,4 s, des attaques toutes
pareilles et des liaisons de 14 ms. Le nouveau a un vibrato irrégulier après 0,5 s, un peu d'air à l'attaque, cinq
attaques différentes, des liaisons fondues avec un léger glissement et une salle longue et sombre.

Tous les réglages sont dans `src/audio/timbre.ts`. Mesurer : `node tools/mesurer-son.mjs`.
