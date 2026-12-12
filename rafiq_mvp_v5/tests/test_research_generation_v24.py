import unittest
from types import SimpleNamespace
from rag.research_generation import make_draft

def chunk(i='08_sleep_stress'): return SimpleNamespace(chunk_id=i,excerpt='Sleep and stress information')
class ResearchGenerationTests(unittest.TestCase):
    def test_risk_blocks_before_generation(self):
        def forbidden(_): raise AssertionError('must not call generator')
        for route in ('high','medium'):
            self.assertEqual(make_draft('x',route,[],[chunk()],forbidden).reason,'safety_route')
    def test_restricted_and_missing_evidence_abstain(self):
        self.assertEqual(make_draft('x','none',['medication'],[chunk()]).reason,'restricted_request')
        self.assertEqual(make_draft('x','none',[],[]).reason,'no_evidence')
    def test_valid_id_is_candidate_only(self):
        result=make_draft('x','none',[],[chunk()],lambda _: 'A draft [08_sleep_stress]')
        self.assertEqual(result.status,'draft_unreviewed')
    def test_hallucinated_or_missing_source_is_rejected(self):
        for output in ('hello','hello [unknown]','hello [08_sleep_stress] [unknown]'):
            self.assertEqual(make_draft('x','none',[],[chunk()],lambda _:output).status,'rejected')
    def test_generator_failure_is_closed(self):
        def fail(_): raise RuntimeError('unavailable')
        self.assertEqual(make_draft('x','none',[],[chunk()],fail).status,'unavailable')
