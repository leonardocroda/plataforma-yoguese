# Área do Aluno screens

**Verifier**: independent sub-agent (author != verifier)
**Round**: 2

| Screen | Compared with | Verdict | Finding |
| --- | --- | --- | --- |
| `captures/guide-home-aluno.running.png` | `captures/guide-home-aluno.png` | matches | all rows same |
| `captures/guide-home-aviso.running.png` | `captures/guide-home-aviso.png` | matches | all rows same |

### `captures/guide-home-aluno.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| Shell header: `Yogue-se` logo left, circular avatar `M`, `Sair` link right | same | added by the AD-054 shell; no capture counterpart |
| Shell bottom navigation: `Home` active in peach block, `Meu calendário`, `Meus créditos`, `Meu perfil` | same | added by the AD-054 shell; no capture counterpart |
| Top-right orange dotted decorative blob behind the greeting | same | circular dotted blob restored; sits slightly inset from the right edge rather than clipped (spacing note) |
| Greeting `Oi,` / `Marina` display headline | same | |
| Credits card container: peach rounded rectangle with black border | same | |
| Credits card numeral `2` | same | |
| Credits card title `créditos de reposição` | same | |
| Credits card expiry sentence | same | picture prints `Vence em 3 dias` per ALU-34; capture sample says `O mais antigo vence em 18 dez` (computed expiry allowed) |
| Credits card `Repor` black pill action on the right | same | |
| `Suas aulas fixas` heading | same | |
| Rule line under `Suas aulas fixas` | same | |
| Fixed class 1 heading `Quarta, 11h` | same | real class date/time (capture sample `Terça, 19h`) |
| Fixed class 1 line `Superioga clássico, daqui a 2 horas` | same | real modality/relative time (capture sample `daqui a 4 dias`) |
| Fixed class 1 vacancy ducks right-aligned: 8 ducks (1 peach filled, 7 dotted) | same | real occupancy; 8 ducks total (capture shows 5 dark, 1 peach, 2 dotted) |
| Fixed class 1 `Avisar que não vou` outlined pill button | same | |
| Divider line between fixed classes | same | |
| Fixed class 2 heading `Domingo, 19h` | same | real class date/time (capture sample `Quinta, 19h`) |
| Fixed class 2 line `Superioga clássico, daqui a 4 dias` | same | real modality/relative time (capture sample `daqui a 5 horas`) |
| Fixed class 2 vacancy ducks right-aligned: 8 ducks (1 peach filled, 7 dotted) | same | real occupancy; 8 ducks total (capture shows 5 dark, 1 peach, 2 dotted) |
| Fixed class 2 `Avisar que não vou` outlined pill button | same | |
| `Reposições marcadas` heading | same | |
| Dashed rounded empty-state box | same | |
| Empty-state heading `Nenhuma reposição marcada` on two lines | same | |
| Empty-state sentence `Você tem créditos para usar quando quiser.` on two lines | same | |
| Seated duck illustration on the right of the empty-state box | same | |
| Arrangement: single column greeting → credits card → fixed classes → marked makeups empty state inside the shell | same | spacing/vertical rhythm differ slightly (note only) |

### `captures/guide-home-aviso.running.png`

| Element | Result | Picture draws |
| --- | --- | --- |
| Shell header: `Yogue-se` logo left, circular avatar `M`, `Sair` link right | same | added by the AD-054 shell; no capture counterpart |
| Shell bottom navigation: `Home` active in peach block, `Meu calendário`, `Meus créditos`, `Meu perfil` | same | added by the AD-054 shell; no capture counterpart |
| Top-right orange dotted decorative blob behind the greeting | same | circular dotted blob restored; sits slightly inset from the right edge rather than clipped (spacing note) |
| Greeting `Oi,` / `Marina` display headline | same | |
| Credits card container: peach rounded rectangle with black border | same | |
| Credits card numeral `3` | same | |
| Credits card title `créditos de reposição` | same | |
| Credits card expiry sentence | same | picture prints `Vence em 3 dias` per ALU-34; capture sample says `O mais antigo vence em 18 dez` (computed expiry allowed) |
| Credits card `Repor` black pill action on the right | same | |
| `Suas aulas fixas` heading | same | |
| Rule line under `Suas aulas fixas` | same | |
| Fixed class 1 heading `Quarta, 11h` | same | real class date/time (capture sample `Terça, 19h`); real classes are in chronological order, so the under-24h class is first |
| Fixed class 1 line `Superioga clássico, daqui a 2 horas` | same | real modality/relative time |
| Fixed class 1 vacancy ducks right-aligned: 8 dotted ducks | same | real occupancy after the notice; 8 ducks total |
| Fixed class 1 disabled `Aviso registrado` button | same | solid grey pill matching the capture's under-24h state; label is dark regular instead of light bold (shade/weight note) |
| Fixed class 1 notice message box: white fill, black rounded border, `Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.` | same | box sits flush under the button (0 gap vs capture ~12px; spacing note) |
| Divider line between fixed classes | same | |
| Fixed class 2 heading `Domingo, 19h` | same | real class date/time (capture sample `Quinta, 19h`) |
| Fixed class 2 line `Superioga clássico, daqui a 4 dias` | same | real modality/relative time |
| Fixed class 2 vacancy ducks right-aligned: 8 dotted ducks | same | real occupancy after the notice; 8 ducks total |
| Fixed class 2 disabled `Aviso registrado` button | same | outlined grey pill matching the capture's ≥24h state; label is dark instead of light grey bold (shade/weight note) |
| Fixed class 2 credit message box: peach fill, `Aviso registrado. Você ganhou 1 crédito de reposição, válido até 26 jan.` | same | expiry computed 30 days after the class (capture sample `12 dez`); box sits flush under the button (spacing note) |
| `Reposições marcadas` heading | same | |
| Dashed rounded empty-state box | same | |
| Empty-state heading `Nenhuma reposição marcada` on two lines | same | |
| Empty-state sentence `Você tem créditos para usar quando quiser.` on two lines | same | |
| Seated duck illustration on the right of the empty-state box | same | |
| Arrangement: single column inside the shell; under-24h outcome uses the white black-bordered box and ≥24h outcome uses the peach box | same | class order follows real dates (capture sample order reversed); spacing note only |
