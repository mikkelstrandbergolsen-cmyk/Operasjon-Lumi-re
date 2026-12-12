# Ytelse

Målt med `tests/visuell.py` i synlig Google Chrome, Apple M4, 1100 x 750, høy profil. Fire sekunder per modus. ms = median, 95- og 99-persentil.

| Modus | Før (Codex, 13:58) | Etter (Claude, 2026-12-12) |
|---|---|---|
| Ro, Torvet | 45,5 fps, 16,7/33,5/50 ms, 809 k trekanter | 60 fps, 16,7/16,8/17,1 ms, 953 k |
| Gange, Markens | 53,8 fps, 16,7/33,4/33,6 | 60 fps, 16,7/16,8/17,1, 924 k |
| Løping | 46,8 fps, 16,7/33,6/34,2 | 60 fps, 16,7/16,8/17,6, 892 k |
| Bil | 48,5 fps, 16,7/33,4/33,9 | 60 fps, 16,7/16,8/17,1, 768 k |
| Odderøytoppen | 58 fps, 16,7/17,6/33,4 | 60 fps, 16,7/16,8/17,0, 513 k |

Viktig: førmålingen gikk med pikselforhold 0,75 (dynamisk oppløsning hadde slått inn), ettermålingen med 1. Maskinen var trolig mer belastet under førmålingen. Tallene viser at etterversjonen holder 60 fps på denne Macen, ikke at den er raskere. Trekantene økte med cirka 18 % (løvkort og fasadedetaljer).

Audit (`tests/audit.py`), tegnekall og trekanter i enkeltbilder:

| Visning | Torvet | Markens | Odderøya |
|---|---|---|---|
| Mac 1440 | 845 / 740 k | 1 381 / 733 k | 95 / 346 k |
| iPhone 393 | 324 / 385 k | 544 / 416 k | 53 / 200 k |

Markens på Mac har flest tegnekall (1 381). Det er neste sted å slå sammen geometri.
