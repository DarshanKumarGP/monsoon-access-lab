import json
import gzip
import unittest
from pathlib import Path
from prepare_multimodal import build, profile, AREAS

class Profiles(unittest.TestCase):
    def test_permissions(self):
        for mode in ["drive","walk","cycle"]:
            self.assertIsNone(profile({"highway":"residential","access":"private"},mode))
        self.assertEqual(profile({"highway":"footway","access":"private","foot":"yes"},"walk"),[4.8,0])
        self.assertIsNone(profile({"highway":"steps"},"cycle"))
        self.assertIsNone(profile({"highway":"motorway"},"walk"))
        self.assertIsNone(profile({"highway":"primary","motor_vehicle:conditional":"yes @ day"},"drive"))
        self.assertEqual(profile({"highway":"primary","oneway":"yes","oneway:bicycle":"no"},"cycle"),[15,0])
        self.assertEqual(profile({"highway":"primary","oneway":"yes"},"walk"),[4.8,0])

    def test_reproduce_both_snapshots(self):
        for area in AREAS:
            source=json.loads(gzip.decompress(Path("data-sources",area+".json.gz").read_bytes()))
            actual=json.dumps(build(source),separators=(",",":"))+"\n"
            self.assertEqual(actual,Path("src/data",area+"-modes.json").read_text(encoding="utf8"))

if __name__=="__main__":
    unittest.main()
