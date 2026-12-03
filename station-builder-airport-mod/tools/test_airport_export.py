import json
import unittest
from pathlib import Path
from airport_blueprint import generate

class BlueprintTest(unittest.TestCase):
    def test_connected_game_blockstates(self):
        f=Path(__file__).resolve().parents[1]/'src/main/resources/assets/station_builder/blueprints/airport.json'
        data=json.loads(f.read_text()); palette=data['palette']
        cells={(x,y,z):palette[i] for x,y,z,i in data['blocks']}
        self.assertEqual(len(cells),len(data['blocks']))
        moves={'north':(0,-1),'south':(0,1),'east':(1,0),'west':(-1,0)}
        def follow(pos,until_chest):
            seen=set()
            while pos not in seen:
                seen.add(pos);state=cells[pos]
                if state.startswith('minecraft:chest'): return pos,seen
                self.assertTrue(state.startswith('airport_baggage:'), (pos,state))
                facing=state.split('facing=')[1].rstrip(']')
                dx,dz=moves[facing];pos=(pos[0]+dx,pos[1]-(1 if ':slope[' in state else 0),pos[2]+dz)
                self.assertIn(pos,cells)
            if until_chest:self.fail('Outgoing route looped')
            return pos,seen
        for row,z,target in [('A',30,(99,-5,30)),('B',50,(11,-5,50))]:
            for x in (27,37,47,57,67,77):
                end,seen=follow((x,1,z-4),True)
                self.assertEqual(end,target)
                self.assertEqual(sum('curtain_belt' in cells[p] for p in seen),1)
                self.assertEqual(sum(':slope[' in cells[p] for p in seen),6)
        for z in (25,40):
            start=(3,1,z);end,seen=follow(start,False)
            self.assertEqual(end,start);self.assertEqual(len(seen),34)
    def test_generated_layout_and_export_match_count(self):
        blocks,layout=generate()
        self.assertEqual(len(blocks),34643)
        self.assertEqual(len(layout.counters),12)

if __name__=='__main__':unittest.main()
