# Airport prototype — work in progress, not a mod release

`airport_blueprint.py` builds a draft symbolic 111×99-block terminal with a main
floor, curved glass roof, two parallel check-in rows, separate arrivals zone,
security, gates and an underground room. It currently only writes a JSON design:
`python3 station-builder-mod/tools/airport_blueprint.py output.json`.
It is not a Minecraft schematic and is not included in the constructor.

`airport_routing.py` describes 12 counter feeders joining two opposite-direction
collector lines, each crossing a curtained opening and descending to a separate
storage point. All counter/collector surfaces are at the same low level. Its
small simulator checks a hypothetical one-item-per-cell transfer and backpressure;
this is neither the locksmith conveyor nor server code. A diagonal downward
transition needs a real sloped block; a merging junction needs a real transfer
and arbitration mechanism. The simulator is a draft, not a fairness or client
animation guarantee.

Run `python3 -m unittest discover -s station-builder-mod/tools -p 'test_airport_routing.py' -v`.
These tests are Python-only, not Forge GameTests.

Before any mod release: implement actual suitcase insertion, rendering and
inventory semantics; merge and slope blocks, rotation, backpressure, chunk
boundaries and persistent state; animated curtains; connect the basement and
arrivals system; implement and test safe placement. The current constructor
requires air at target positions and does not excavate the space between blocks,
so this draft cannot safely create an underground room in normal terrain.
Interior content and routing need further verification, followed by Forge build,
server GameTests and client visual testing. Security scanners, gate signs and
arrival carousels in the draft are symbolic/decorative only.
