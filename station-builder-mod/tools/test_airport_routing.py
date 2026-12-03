import unittest
from airport_routing import Simulator, design, validate

class RoutingTest(unittest.TestCase):
    def test_all_twelve_inputs_reach_correct_store(self):
        layout=design(); validate(layout); sim=Simulator(layout)
        for name in layout.counters: self.assertTrue(sim.insert(name,name))
        for _ in range(1000): sim.tick()
        self.assertFalse(sim.occupied)
        self.assertEqual(set(sim.received['A']),{f'A{i}' for i in range(1,7)})
        self.assertEqual(set(sim.received['B']),{f'B{i}' for i in range(1,7)})

    def test_opposite_directions_and_equal_height(self):
        l=design()
        self.assertEqual(l.segments[(40,1,30)].next,(41,1,30))
        self.assertEqual(l.segments[(40,1,50)].next,(39,1,50))
        for name,p in l.counters.items():
            q=p
            while l.segments[q].role=='feeder':
                self.assertEqual(q[1],1)
                q=l.segments[q].next
            self.assertEqual(q[1],1)

    def test_jam_preserves_each_item_until_space_is_available(self):
        layout=design(); sim=Simulator(layout,storage_capacity=0)
        for name in layout.counters: self.assertTrue(sim.insert(name,name))
        for _ in range(1000): sim.tick()
        self.assertEqual(set(sim.occupied.values()),set(layout.counters))
        self.assertEqual(len(sim.occupied),12)
        sim.storage_capacity=100
        for _ in range(1000): sim.tick()
        self.assertEqual(len(sim.occupied),0)
        self.assertEqual(set(sim.received['A']+sim.received['B']),set(layout.counters))

    def test_counter_rejects_second_item_when_busy(self):
        sim=Simulator(design())
        self.assertTrue(sim.insert('A1','first'))
        self.assertFalse(sim.insert('A1','second'))
        self.assertEqual(list(sim.occupied.values()),['first'])

    def test_merge_does_not_overwrite(self):
        l=design(); sim=Simulator(l)
        # One parcel on collector and one on its perpendicular feeder compete
        # for the same free collector segment.
        sim.occupied[(36,1,30)]='main'; sim.occupied[(37,1,29)]='feeder'
        sim.tick()
        self.assertEqual(set(sim.occupied.values()),{'main','feeder'})
        self.assertEqual(len(sim.occupied),2)
        for _ in range(300): sim.tick()
        self.assertEqual(set(sim.received['A']),{'main','feeder'})


class BuildingDraftTest(unittest.TestCase):
    def test_structure_and_conveyor_are_consistent(self):
        from airport_blueprint import generate
        blocks, layout=generate()
        self.assertGreater(len(blocks),30000)
        self.assertEqual(len(layout.counters),12)
        self.assertTrue(all(blocks[pos]=='baggage_'+node.role for pos,node in layout.segments.items()))
        self.assertEqual(blocks[(100,-7,56)],'basement_floor')
        self.assertEqual(blocks[(55,0,0)],'floor')
        self.assertNotIn((55,1,0),blocks)

if __name__ == '__main__': unittest.main()
