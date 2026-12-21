# City layout: what is left after the faults pass (2026-12-21)

Same 96 tiles, same questions, Astra 6.3 only lists faults. 105 notes before, **73 now**; high: 13 before, **6 now**. Paint check: 5. Branch `city-faults`. No road width was changed.

## Checked and really left
| Place (x, z) | What | Why it is still open |
|---|---|---|
| 347,149 | short three-lane connector without lane dividers | short piece between two junctions, not drawn yet |
| -15,22 | barrier of the bus loop is 9 m, longer in the photos | the map has only this 9 m; the rest would be a guess |
| -17,25 | no lane guides around the bus loop | not in the map, only in photos |
| 9,-8 | no white triangle marking north of the Scramble | not in the map, only in photos |
| 65,218 and -69,269 | bus lane without red surface and lettering | not built |
| -529,-144 and 224,196 | mapped stop sign without a stop line | not built |
| 476,-61 and 212,163 | inner line of a split approach has no signal pole of its own | no kerb beside it to stand on |
| -266,-87 and 437,-63 | gap in the lane line | not built |
| 464,-65, -391,-38, -106,-311 | small notch in the kerb | not built |
| 89.6,297.3 | mapped crossing over 10 m without bars of its own (audit) | overlaps its neighbour |
| -366.6,-162.9, -365.7,-163.2, -114.7,-325, -112.2,-310.2, 16.6,-102.8 | the 5 of the paint check: stripes end before the kerb | two crossings meet at one corner; the first two are one place |

Two of the 13 are not perfect: the barrier (-10,22) above, and (-362,-162), whose stripes follow the map's line but meet the next crossing at the corner.

## High notes of the final run that were checked and rejected
- (-310,-205), (-450,-63): the stripes lie on the map's line from kerb to kerb.
- (-1,-2) Scramble diagonal: unchanged, lies on the map's line.
- (-232,101): the alley has `width=1` in the map; no car fits.
The other two high notes, (-15,22) and (347,149), are in the table above.

## Rejected from the first list, with the reason
- Of the 13 high: (-222,-66) is a road width, which the owner does not want changed; (-241,83) alley of `width=1`; (-166,137) the street exists (way 1349961224, a building passage that Astra's map picture had left out);
  (-23,190) the service road exists in the map; (-108,3) the X of two crossings is the map's own two lines, all bars run one way with one spacing.
- Of the 26 crossing notes, 14 were real and are fixed, 12 rejected. Already on the map's line, kerb to kerb: (-114,-318), (-507,-41), (-503,-29), (-460,-67), (-450,-63), (-456,-52), (-198,-63), (-109,-12), (-15,164), (588,368), (87,296); and the X (-108,3).
- Of the 12 road notes, 5 were real and are fixed ((-525,-63), (-154,80), (-408,-10), (-250,335), (-211,362)), 7 rejected: (561,-213) private parking aisle; (-19,-11) entrance of a pedestrian street;
  (-219,128) and (-241,83) alley of `width=1`; (-166,137) and (-23,190) exist; (524,368) lies on the border of the play area.

## Astra's final list, as written
Outside the places named above these notes (mostly medium and low: junction shape, islands, lane lines) were **not** checked one by one against the map. They are claims, not proven faults. z is south.

- A03 m crossing_shape -339 -324 / The crossing at the service-road mouth has a noticeably shortened outer stripe and an uneven end. / The mapped crossing spans the service-road entrance with a continuous band of parallel stripes.
- A03 m junction_shape -355 -309 / The service-road bend flares into a broad triangular patch of asphalt on its inside. / The road follows a tighter bend with a defined inside corner.
- A04 m junction_shape -229 -318 / The northern kerb forms a rounded protrusion followed by an abrupt inward step near the side-road junction. / The adjoining road ends alongside the main carriageway without this irregular kerb transition.
- A05 m crossing_shape -114 -319 / The diagonal crossings form a compressed X, with the southwest and southeast ends pulled inward. / Both diagonals should extend toward the four corners along the mapped crossing paths.
- A05 m junction_shape -106 -311 / The southeast kerb has a pronounced inward notch immediately beyond the diagonal crossing. / The kerb should transition smoothly into the southbound road.
- A08 m island_wrong 152 -301 / A long narrow raised median extends north from the crossing and ends abruptly in the carriageway. / The mapped carriageways meet continuously here without a raised island.
- B02 m stop_line_wrong -408 -213 / A short stop line sits beyond the southeast crossing, on the outgoing side of Orchard Road. / Orchard Road is one-way southeast here. The stop line belongs on the northwest approach.
- B03 h crossing_shape -310 -205 / Only four short zebra bars occupy the middle of the junction mouth, leaving substantial unpainted gaps at both ends. / The oblique crossing extends across the entire mouth of the northeast street between the two pavement corners.
- B03 m crossing_shape -363 -163 / The eastern crossing is a short isolated group of bars separated from the adjoining crossing. / The two marked crossings meet at a common bend and form a continuous pedestrian route.
- B08 m random_lane_paint 152 -197 / The two northbound lane dividers end abruptly where a single divider starts halfway between them. / The two-to-three-lane transition should have continuous guidance into the additional lane.
- B08 m lane_paint_missing 152 -274 / The northern approach has no visible lane dividers across either carriageway. / Meiji-dori has three northbound lanes and two southbound lanes requiring lane separation outside the junction.
- C01 m stop_line_wrong -529 -144 / The northeast approach to the triangular island has no stop line before the zebra crossing. / The mapped stop sign calls for a stop line on the incoming approach.
- C03 m crossing_shape -362 -162 / The side-street zebra consists of five short, separated diagonal slivers beside the main crossing. / The mapped crossing forms a continuous band across the side-street mouth.
- C04 m lane_paint_missing -266 -87 / The centre line disappears for roughly 34 metres along the main road through the staggered side streets. / The two-lane main road should retain centre markings between junction mouths and the signalised crossing.
- C05 m junction_shape -176 -102 / The eastern kerb swells outward into a rounded lobe opposite the side street. / The eastern kerb should follow the straight residential street through the junction.
- C05 m junction_shape -116 -75 / The connection between the offset streets expands into a broad, irregular triangular apron. / The offset street ends should retain their narrow outlines with a compact connection.
- C06 l junction_shape -69 -64 / Both kerbs bulge outward at the bend near the bottom edge. / The residential road should bend without the rounded expansion.
- C07 l crossing_shape 18 -100 / A short isolated zebra bar sits beside the western end of the southwest diagonal. / The diagonal should terminate with complete, consistently spaced bars at the kerb.
- C11 l random_lane_paint 452 -117 / A short isolated white lane divider appears just inside the side-street junction. / The additional lane divider should begin beyond the junction and continue along the three-lane approach.
- C11 m junction_shape 463 -65 / A small triangular asphalt projection sticks out beneath the southern end of the zebra crossing. / The carriageway edge should continue smoothly along the southern kerb.
- C12 m random_lane_paint 566 -132 / Two solid lane-divider segments extend into the junction beyond the northeast-bound stop line. / The approach lane dividers should end at the stop line, leaving the junction clear.
- D01 m crossing_shape -503 -29 / The southern crossing has shortened, uneven bars at its western end. / The marked crossing should extend consistently across the full side-road mouth.
- D01 m crossing_shape -592 23 / The crossing at the western boundary ends short of the eastern kerb. / The zebra should continue across the residential approach to the corner.
- D02 h crossing_shape -450 -63 / The eastern zebra crosses the main road at an almost perpendicular angle. / The mapped crossing runs nearly north–south, with a slight bend near its northern end.
- D02 m crossing_shape -456 -52 / The southern zebra has a very short western bar and an irregular, tapered outline. / The crossing should form a continuous diagonal band across the southern approach.
- D02 m junction_shape -391 -38 / A squared projection and abrupt notch interrupt the northern edge of the southeast branch. / The branch should diverge smoothly from the east–west residential road.
- D02 m junction_shape -442 3 / The eastern end of the short connecting street flares into a large triangular paved area. / The connector should meet the north–south service road with a compact T-junction.
- D03 m junction_shape -391 -38 / The diagonal branch has a conspicuous stepped indentation immediately after the fork. / The road edge should follow the diagonal departure without an intermediate step.
- D05 m crossing_shape -108 3 / The two diagonal crossings form a compressed, irregular X with uneven ends. / Both diagonals should extend across the junction along the mapped alignments, with a consistent shared stripe direction.
- D05 m crossing_shape -100 -8 / The northeastern end of the diagonal crossing stops short of the corner. / The diagonal should reach the northeastern pedestrian landing beside the adjoining crossings.
- D05 l lane_paint_missing -133 -24 / The centre line breaks abruptly where the road expands to four lanes. / Lane markings should transition smoothly into the four-lane approach.
- D06 h crossing_shape -1 -2 / The central diagonal crossing is shifted west and terminates well west of the southeastern corner. / The diagonal should follow the mapped alignment between the northwestern and southeastern pedestrian landings.
- D06 h island_wrong -15 22 / A short isolated curved divider sits behind the southern crossing, leaving a broad uninterrupted asphalt area. / The bus turning loop has a longer curved separation with guardrails and channelised approaches, visible in the photographs.
- D06 m lane_paint_missing -17 25 / The bus turning approach and curved connection have almost no directional or channelising paint. / The photographs show curved lane guidance, dashed boundaries and directional arrows around the bus loop.
- D06 m yellow_strip_wrong -17 -12 / A detached yellow dashed strip runs across the asphalt inside the northwestern junction corner. / The yellow pedestrian guidance strip should remain on the pavement alongside the kerb.
- D07 m lane_paint_missing 9 -8 / The asphalt between the northern crossing and the central diagonal is completely unmarked. / The reference photo shows a prominent white triangular channelising marking in this area.
- D08 l lane_paint_missing 195 -10 / The eastern approach centre line ends several metres before the stop line, leaving an unmarked gap. / The centre line should continue towards the crossing and meet the inner end of the stop line.
- D08 m random_lane_paint 176 15 / Several short disconnected white lane segments appear immediately south of the crossing beside the service-road mouth. / Lane dividers should follow the carriageway continuously and align with the lanes approaching the junction.
- D10 m crossing_shape 391 -43 / The westernmost stripe of the southern side-road crossing is cut short, leaving a detached white stub. / The crossing should form a continuous band of full-length stripes across the side road.
- D10 l stop_line_wrong 391 -39 / The stop line covers only a short section of the approaching lane. / The stop line should span the full approaching lane before the crossing.
- D11 m lane_paint_missing 437 -63 / The lane divider disappears for a long stretch before reappearing beside the two directional arrows. / The three-lane approach should have continuous lane guidance through this stretch.
- D11 l island_wrong 464 -65 / The triangular island has a small pointed projection and notch immediately beside the diagonal crossing. / The island edge should follow the continuous diagonal boundary shown on the map.
- D11 m signals_wrong 476 -61 / The three-lane approach has a stop line but no nearby signal pole on either side. / The map identifies a signalised stop point on this approach.
- E02 m junction_shape -440 67 / The three-way junction flares into a broad triangular asphalt area with a pronounced indentation on its southern edge. / The residential road bends northeast with a more compact southeast service-road branch.
- E03 m junction_shape -356 67 / The western side-road mouth flares northward into a triangular bulge. / The western road meets the through road at a compact T-junction.
- E04 h road_mismatch -232 101 / The eastward service road ends against empty pavement. The narrow connecting street is absent. / A narrow unclassified street runs southeast from Dogenzaka, meets the service road and continues farther south.
- E06 l junction_shape -29 58 / The eastern kerb of the northbound carriageway has a small outward bulge opposite the side street. / The kerb should follow a smooth continuous curve past the junction.
- E08 m lane_paint_missing 207 74 / One of the two dashed lane dividers ends abruptly on the southbound carriageway without a marked merge. / Lane markings should guide traffic through the transition from three lanes to two.
- E10 m island_wrong 329 135 / The triangular splitter island ends too early, leaving a broad area of open asphalt at the fork. / The mapped island extends approximately 10 metres farther southwest.
- E10 m island_wrong 360 105 / The central splitter ends short of the side-road junction, leaving a wide gap between carriageways. / The mapped splitter continues northeast to the junction.
- F01 m road_mismatch -591 216 / No residential carriageway is visible along the western edge inside the play area. / A northbound residential street runs along the western edge.
- F03 m lane_paint_missing -346 211 / The long eastbound service road has no lane divider between the junction and the fork. / The map identifies this section as a two-lane service road.
- F06 m crossing_shape -12 164 / The easternmost zebra stripe is cut short, leaving an uneven end to the crossing. / The marked crossing should have full-length parallel stripes across the carriageway.
- F06 m junction_shape -74 186 / The southeastern corner of the side-road junction bulges outward into the adjoining pavement. / The side road meets the diagonal street with a continuous corner and no extra asphalt lobe.
- F07 m lane_paint_missing 65 218 / The outer eastbound lane has ordinary grey asphalt with no bus-lane markings. / The street photograph shows red bus-lane surfacing with white Japanese lettering and operating hours.
- F07 m island_wrong 97 210 / The longitudinal separators terminate and restart across a broad opening in the carriageway. / The parallel carriageways continue through this section without a mapped connecting junction.
- F08 m island_wrong 140 195 / The longitudinal traffic separators stop and restart at staggered positions, leaving an open stretch between opposing lanes. / The carriageways continue along Tamagawa-dori without a junction or median crossover here.
- F08 m signals_wrong 212 163 / The inner two-lane approach has a stop line but no corresponding signal pole nearby. / The map shows a separate signalised stop point for the inner approach.
- F09 m stop_line_wrong 224 196 / The curved side road has a zebra crossing but no stop line on its approach. / The mapped stop sign requires a stop line before the crossing.
- F09 m island_wrong 213 173 / The westbound single lane and adjoining two-lane carriageway merge into uninterrupted asphalt near the junction. / A narrow separator extends westwards from the triangular island between these carriageways.
- F09 m lane_paint_missing 309 139 / One divider disappears as the five eastbound lanes separate, leaving a broad unmarked gap. / The two-lane and three-lane outgoing branches should remain visibly separated.
- F10 h lane_paint_missing 347 149 / The broad southbound connector between the two east-west carriageways has no lane dividers. / The mapped three-lane connector should have two lane dividers.
- F10 m island_wrong 330 135 / The pointed island between the northeast branch and eastbound road begins too far northeast. / The island should taper westwards to approximately x324, z137.
- F10 l crossing_shape 376 167 / The easternmost zebra bar is cut short, leaving a conspicuous notch at the kerb. / The crossing should have full-length bars across the side-road mouth.
- G01 l road_mismatch -591 -232 / The playable strip beside the northwest boundary has no residential carriageway. / A northbound residential road runs along the boundary, partly inside the playable area.
- G06 m lane_paint_missing -69 269 / The entire outer lane has plain grey asphalt. / The street photo shows a red bus lane with large white Japanese lettering and operating hours.
- G07 m crossing_shape 87 297 / The diagonal zebra is shortened at both ends, leaving gaps before the kerbs. / The diagonal crossing extends from the southwest corner to the northeast kerb.
- G07 m stop_line_wrong 90 302 / A short white stop line sits beyond the southern side-road zebra, inside the junction. / The stop line belongs before the zebra on the incoming half of the side road.
- G07 m stop_line_wrong 89 307 / The southern approach has no stop line before its signalised zebra. / A transverse stop line should precede the crossing on the left-hand approach lane.
- G10 m island_wrong 339 272 / The zebra crossing continues uninterrupted through the central divider, with a narrow pointed island beside it. / The two carriageways have separate crossing sections with a central pedestrian refuge.
- G12 l lane_paint_missing 584 242 / The centre line ends well before the stop line, leaving a long unmarked approach to the crossing. / The two-lane road should retain its centre line up to the crossing approach.
- H12 m road_mismatch 524 368 / Pavement fills the area where the side street bends at the play boundary. / An unclassified street bends around the southwest corner of the building, extending slightly into the playable area.
- H12 m crossing_shape 588 368 / The zebra crossing runs nearly perpendicular to the residential street. / The crossing runs more obliquely across the street, approximately parallel to the adjoining main road.
