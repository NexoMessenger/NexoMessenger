# Detailed airport interior proposal

These are design-time block diagrams derived from the tested 0.5.0 layout,
not an update to the JAR. `make_detail.py` locally uses Pillow and the existing
airport generator. Its assertions check that outbound baggage routes stay in
place, each arrival loop remains closed, and the listed passenger and service
positions are reachable without walking over belts. These are static checks,
not Forge gameplay tests. Rendered curtains are visual markers.

Proposal: more substantial counters with low edging; three security belts with
curtained scanner tunnels and separate passenger arches; two arrival carousels
with independent hand-fed service strips passing through curtained wall openings.
The security scanner does not yet inspect contents. The feed to arrivals is
manual and separate from outbound registration and flights. None of these
proposed new connections has been implemented or tested in the mod yet.
