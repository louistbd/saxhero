# Pourquoi le premier son de sax déplaît

Mesures faites sur les fichiers et sur le rendu du vrai moteur. Elles disent ce qui diffère d'un sax joué ;
**seule l'oreille dit ce qui est beau**, et personne n'a encore jugé les nouveaux sons.

| Piste | Mesure | Conclusion |
| --- | --- | --- |
| Tenue sans vie | hauteur à 0 ou 1 cent près, niveau à 0,2–0,5 dB près ; un ténor joué avec vibrato bouge de 5–10 cents et 2–4 dB | cause probable, la plus nette |
| Vibrato | aucun dans la source ; celui du jeu était parfaitement régulier et ne touchait que la hauteur | cause probable |
| Attaques | un seul son par note, départ toujours identique | cause probable sur les notes répétées |
| Liaisons | passage en 14 ms, et la note liée entrait à 0,95 s dans le son ; le timbre saute de 2,4 dB par bande entre voisines | cause probable |
| Salle | la même que l'orchestre, assez claire | possible, non prouvé |
| Débit de 64 kbit/s | l'aigu baisse pareil dans le fichier d'origine et dans le mp3 (18 à 19 dB de 5 à 11 kHz) | pas la cause principale |
| Boucle | les deux bouts se ressemblent, justesse tenue à 4,4 cents | pas de défaut mesuré |
| Correction de hauteur | la source était déjà juste ; le jeu n'a presque rien corrigé | pas la cause |

Aucun défaut à réparer d'urgence n'a été trouvé : le son du jeu ne change pas avant le choix.

## Remplacer le son du jeu après le choix

1. Copier `tools/ecoute/sons/<lettre>/` dans `public/sons/`.
2. Mettre la voix choisie de `tools/ecoute/candidats.ts` dans `GAME_SAX` (`src/audio/timbre.ts`).
3. Ne garder que ce son dans `CREDITS.md`, puis `npm run verifier` et `node tools/mesurer-son.mjs`.
