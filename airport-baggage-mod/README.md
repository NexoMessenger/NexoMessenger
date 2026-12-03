# Airport baggage (work in progress)

Forge 1.20.1 experimental standalone prototype. Not the airport building and
not yet integrated into the constructor. Do not replace the locksmith mod.

An individual low belt holds one suitcase item. Right-click with a suitcase to
place one; right-click with an empty hand to retrieve it. Segments transfer to
any neighbouring belt in their forward direction, enabling merges and turns.
A slope sends to the forward block one Y lower. The destination can be a Forge
item-handler inventory. A full/blocked/unloaded destination must keep the bag
on the belt. The curtains and suitcase are renderer prototypes. Creative tab
contains test blocks and empty suitcase item; it is not a storage container.

Not a finished release: automatic flight-to-carousel loading, sorter, full airport, animated/visual
quality of ramps and curtains, client interaction and full long-route tests
still need work. Transfers are not claimed to be crash-atomic across chunks.
Verify game tests and test the graphical client before distribution.
