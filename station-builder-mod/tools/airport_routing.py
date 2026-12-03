#!/usr/bin/env python3
"""Draft airport baggage topology and deterministic reference simulation.

This is design-time Python, NOT a Forge implementation.  The constructor does
not load this file. Positions are relative to the hall floor at y=0. The
construction, geometry, custom block states, chunk handling and persistence are
still to be implemented and tested in Minecraft.
"""
from dataclasses import dataclass
from typing import Dict, Optional, Tuple

Pos = Tuple[int, int, int]

@dataclass(frozen=True)
class Segment:
    next: Optional[Pos]
    role: str
    row: str

@dataclass
class Layout:
    segments: Dict[Pos, Segment]
    counters: Dict[str, Pos]
    stores: Dict[str, Pos]
    curtains: Dict[str, Pos]


def design() -> Layout:
    """Two independent opposed collectors and twelve low counter feeders.

    Coordinates are conceptual. At each merge the feeder ends immediately
    beside its collector. Slopes are adjacent horizontal+vertical steps, NOT
    currently supported by the existing locksmith conveyor.
    """
    seg: Dict[Pos, Segment] = {}
    counters: Dict[str, Pos] = {}
    stores: Dict[str, Pos] = {}
    curtains: Dict[str, Pos] = {}
    for row, z, direction in [('A', 30, 1), ('B', 50, -1)]:
        collector = [(x, 1, z) for x in (range(20, 91) if direction == 1 else range(90, 19, -1))]
        last = collector[-1][0]
        # A room boundary is crossed at each edge, followed by a 6-block drop.
        curtain = (last + direction, 1, z)
        descent = [(last + direction * (i + 1), 2 - i, z) for i in range(1, 7)]
        basement = (last + direction * 8, -5, z)
        destination = (last + direction * 9, -5, z)
        path = collector + [curtain] + descent + [basement, destination]
        assert len(path) == len(set(path))
        curtains[row] = curtain; stores[row] = destination
        for i, pos in enumerate(path):
            assert pos not in seg
            role = 'collector' if i < len(collector) else ('curtain' if pos == curtain else 'storage' if pos == destination else 'basement' if pos == basement else 'slope')
            seg[pos] = Segment(path[i+1] if i+1 < len(path) else None, role, row)
        for j, x in enumerate((27, 37, 47, 57, 67, 77), 1):
            feeder = [(x, 1, zz) for zz in range(z-4, z)]
            counters[f'{row}{j}'] = feeder[0]
            for i, pos in enumerate(feeder):
                assert pos not in seg
                seg[pos] = Segment(feeder[i+1] if i+1<len(feeder) else (x, 1, z), 'feeder', row)
    return Layout(seg,counters,stores,curtains)


def validate(layout: Layout) -> None:
    if len(layout.counters) != 12 or len(set(layout.counters.values())) != 12:
        raise ValueError('Expected twelve distinct counter inputs')
    if len(set(layout.stores.values())) != 2:
        raise ValueError('Rows need separate stores')
    for name, start in layout.counters.items():
        row = name[0]; cur = start; visited = set(); roles = []
        while True:
            if cur in visited or cur not in layout.segments:
                raise ValueError(f'Invalid or cyclic route {name} at {cur}')
            visited.add(cur); node = layout.segments[cur]; roles.append(node.role)
            if node.row != row: raise ValueError('Rows unexpectedly joined')
            if node.next is None: break
            dx,dy,dz=(node.next[i]-cur[i] for i in range(3))
            if abs(dx)+abs(dz)!=1 or abs(dy)>1:
                raise ValueError(f'Disconnected belt {cur} -> {node.next}')
            if dy and node.role != 'slope' and layout.segments[node.next].role != 'slope':
                raise ValueError('Vertical transitions must be ramps')
            cur=node.next
        if cur != layout.stores[row] or roles.count('curtain') != 1 or roles.count('slope') != 6:
            raise ValueError(f'{name} does not reach its warehouse correctly')
        if not all(r in roles for r in ('feeder','collector','storage')):
            raise ValueError('Missing route section')


class Simulator:
    """One object per segment. Arbitration is deterministic, backpressure safe.

    Pure design model; no Minecraft ticks, saving, chunks, physics or rendering.
    Newly vacated slots become available next tick. IDs help check conservation.
    """
    def __init__(self, layout: Layout, storage_capacity: int = 100):
        validate(layout)
        self.layout=layout
        self.storage_capacity=storage_capacity
        self.occupied: Dict[Pos,str] = {}
        self.received: Dict[str,list] = {'A': [], 'B': []}

    def insert(self,counter: str,item: str) -> bool:
        pos=self.layout.counters[counter]
        if pos in self.occupied: return False
        self.occupied[pos]=item
        return True

    def tick(self) -> None:
        old=self.occupied; updated=dict(old); reserved=set()
        # Sort for stable merge arbitration. A blocked input keeps its parcel.
        for pos in sorted(old):
            node=self.layout.segments[pos]; dest=node.next
            if dest is None: # storage positions act as the receiving inventory
                if len(self.received[node.row]) < self.storage_capacity:
                    self.received[node.row].append(old[pos]); del updated[pos]
            elif dest not in old and dest not in reserved:
                updated[dest]=old[pos]; del updated[pos]; reserved.add(dest)
        self.occupied=updated
