"""Contract tests for the static word recordings without a live OpenAI key."""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from build_manifest import describe_clip, json_bytes, manifest_for, read_pack
from generate_openai_clips import main as generate, synthesize
from speech_inventory import INSTRUCTIONS, WORDS, clean_word, clip_filename, clip_inventory, inventory
from validate_audio_assets import load_for_build, validate

BOOK = "pim-met-de-pet"
# Header and payload for validation tests. This is not a recorded pronunciation.
FRAME = bytes.fromhex("fff3c4c4") + bytes(380)


class TestWordInventory(unittest.TestCase):
    def test_normalization_matches_all_browser_implementations(self):
        words = ["Pim!", "‘Hé’", "ÉÉN", "E\u0301", "Ça", "ß", "co-op", "'het'", "aa × ø", "12"]
        script = """
          const fs = require('node:fs');
          const vm = require('node:vm');
          const [path, words] = process.argv.slice(1);
          const source = fs.readFileSync(path, 'utf8');
          const normalizer = source.split('\\n').find(line => line.startsWith('const cleanWord = '));
          console.log(JSON.stringify(vm.runInNewContext(normalizer + '\\nwords.map(cleanWord)', {
            words: JSON.parse(words),
          })));
        """
        for book in WORDS:
            with self.subTest(book=book):
                result = subprocess.check_output([
                    "node", "-e", script, ROOT / "books" / book / "src/js/util.js", json.dumps(words),
                ], text=True)
                self.assertEqual(json.loads(result), [clean_word(word) for word in words])

    def test_pim_inventory_covers_visible_tap_words(self):
        script = """
          const { PAGES, WORDLIST, SEEK_WORDS } = require('./books/pim-met-de-pet/tools/avi-check.js').sandbox();
          const words = PAGES.flatMap(p => [p.text, ...(p.title || [])]
            .filter(Boolean).flatMap(text => text.split(/\\s+/)));
          const labels = PAGES.flatMap(p => (p.hotspots || []).map(h => h.w).filter(Boolean));
          console.log(JSON.stringify([...WORDLIST, ...words, ...labels, ...SEEK_WORDS.map(s => s.w)]));
        """
        raw = json.loads(subprocess.check_output(["node", "-e", script], cwd=ROOT, text=True))
        self.assertEqual({clean_word(word) for word in raw}, set(inventory(BOOK)))


class TestSpeechRequest(unittest.TestCase):
    def test_request_uses_fixed_model_voice_and_exact_word(self):
        with patch("generate_openai_clips.build_opener") as build_opener:
            open_request = build_opener.return_value.open
            open_request.return_value.__enter__.return_value.read.return_value = FRAME
            self.assertEqual(synthesize("pet", "test-key"), FRAME)
        request = open_request.call_args.args[0]
        self.assertEqual(request.full_url, "https://api.openai.com/v1/audio/speech")
        self.assertEqual(request.get_method(), "POST")
        body = json.loads(request.data)
        self.assertEqual(body["model"], "gpt-4o-mini-tts")
        self.assertEqual(body["voice"], "marin")
        self.assertEqual(body["input"], "pet")
        self.assertEqual(body["response_format"], "mp3")
        self.assertNotIn("test-key", request.data.decode())


class TestPackValidation(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.folder = Path(directory.name) / "books" / BOOK
        self.audio = self.folder / "audio"
        self.audio.mkdir(parents=True)
        self.bundle = self.folder / "src" / "words.json"
        self.bundle.parent.mkdir()
        self.manifest_path = self.audio / "manifest.json"
        self.manifest = manifest_for(BOOK, {})
        for key, word in clip_inventory(BOOK).items():
            (self.audio / clip_filename(key)).write_bytes(FRAME)
            self.manifest["clips"][key] = describe_clip(key, word, FRAME)
        self.save_manifest()
        self.bundle.write_bytes(json_bytes(read_pack(BOOK, self.audio)))

    def save_manifest(self):
        self.manifest_path.write_bytes(json_bytes(self.manifest))

    def test_full_update_removes_retired_sentence_but_targeted_update_keeps_it(self):
        key = "sentence:de pet is op."
        old = self.audio / clip_filename(key)
        old.write_bytes(FRAME)
        self.manifest["clips"][key] = describe_clip(key, "de pet is op.", FRAME)
        self.save_manifest()
        with (
            patch("generate_openai_clips.ROOT", self.folder.parents[1]),
            patch("generate_openai_clips.synthesize") as request,
            patch("builtins.print") as log,
        ):
            args = ["generate", BOOK, "--only-missing"]
            with patch.object(sys, "argv", args + ["--ids", "pet"]):
                generate()
            self.assertTrue(old.exists())
            log.assert_not_called()
            with patch.object(sys, "argv", args):
                generate()
            request.assert_not_called()
            log.assert_called_once_with(f"{BOOK}/{key}: removed retired clip", flush=True)
        self.assertFalse(old.exists())
        validate(BOOK, self.folder)

    def test_modified_retired_recording_is_preserved(self):
        key = "sentence:de pet is op."
        old = self.audio / clip_filename(key)
        old.write_bytes(b"local edit")
        self.manifest["clips"][key] = describe_clip(key, "de pet is op.", FRAME)
        self.save_manifest()
        with (
            patch("generate_openai_clips.ROOT", self.folder.parents[1]),
            patch.object(sys, "argv", ["generate", BOOK, "--only-missing"]),
            patch("sys.stderr") as stderr,
            self.assertRaises(SystemExit),
        ):
            generate()
        stderr.write.assert_called_once_with(f"{BOOK}: refusing to remove modified recording {old.name}\n")
        self.assertEqual(old.read_bytes(), b"local edit")
        self.assertIn(key, json.loads(self.manifest_path.read_text())["clips"])

    def test_silent_preview_for_new_book_only_without_audio(self):
        book = "nieuw-boek"
        folder = self.folder.with_name(book)
        folder.mkdir()
        with (
            patch("validate_audio_assets.ROOT", self.folder.parents[1]),
            patch.object(sys, "argv", ["validate", book, "--bundle"]),
            patch.dict(os.environ, {"AVI_SILENT_PREVIEW": "1"}),
            patch("builtins.print") as output,
            patch("sys.stderr"),
        ):
            from validate_audio_assets import main
            main()
            self.assertEqual(json.loads(output.call_args.args[0]), {"clips": {}, "generated": False})
            for invalid in ("../books/nieuw-boek", "bestaat-niet"):
                with patch.object(sys, "argv", ["validate", invalid, "--bundle"]), self.assertRaises(SystemExit):
                    main()
            with patch.dict(os.environ, {"AVI_SILENT_PREVIEW": "0"}), self.assertRaises(SystemExit):
                main()
            (folder / "audio").mkdir()
            with self.assertRaises(SystemExit):
                main()

    def test_valid_pack_supplies_all_words_and_disclosure_flag(self):
        packed = load_for_build(BOOK, self.folder)
        self.assertTrue(packed["generated"])
        self.assertEqual(set(packed["clips"]), set(clip_inventory(BOOK)))

    def test_wrong_provider_model_or_voice_is_rejected(self):
        for field in ("provider", "model", "voice"):
            with self.subTest(field=field):
                canonical = self.manifest["generation"][field]
                self.manifest["generation"][field] = "unexpected"
                self.save_manifest()
                with self.assertRaisesRegex(ValueError, "generation settings"):
                    validate(BOOK, self.folder)
                self.manifest["generation"][field] = canonical

    def test_missing_manifest_is_rejected_by_build(self):
        self.manifest_path.unlink()
        with self.assertRaises(FileNotFoundError):
            load_for_build(BOOK, self.folder)

    def test_missing_narration_is_rejected(self):
        del self.manifest["clips"]["sentence:dit is pim."]
        self.save_manifest()
        with self.assertRaisesRegex(ValueError, "speech inventory"):
            validate(BOOK, self.folder)

    def test_missing_word_is_rejected(self):
        del self.manifest["clips"]["pet"]
        self.save_manifest()
        with self.assertRaisesRegex(ValueError, "manifest clip keys"):
            validate(BOOK, self.folder)

    def test_missing_mp3_is_rejected(self):
        (self.audio / "pet.mp3").unlink()
        with self.assertRaisesRegex(ValueError, "MP3 files"):
            validate(BOOK, self.folder)

    def test_tampered_mp3_is_rejected_even_with_valid_frame_headers(self):
        (self.audio / "pet.mp3").write_bytes(FRAME[:-1] + b"\x01")
        with self.assertRaisesRegex(ValueError, "MP3 hash"):
            validate(BOOK, self.folder)

    def test_wrong_audio_profile_is_rejected(self):
        (self.audio / "pet.mp3").write_bytes(bytes.fromhex("fff384c4") + FRAME[4:])
        with self.assertRaisesRegex(ValueError, "24 kHz, 128 kbps CBR, mono"):
            validate(BOOK, self.folder)

    def test_tampered_bundle_is_rejected(self):
        embedded = read_pack(BOOK, self.audio)
        del embedded["pet"]
        self.bundle.write_bytes(json_bytes(embedded))
        with self.assertRaisesRegex(ValueError, "src/words.json differs"):
            load_for_build(BOOK, self.folder)

    def test_only_missing_regenerates_changed_recording_and_keeps_good_one(self):
        (self.audio / "pet.mp3").write_bytes(FRAME[:-1] + b"\x01")
        arguments = ["generate", BOOK, "--only-missing", "--ids", "pet", "pim"]
        with (
            patch("generate_openai_clips.ROOT", self.folder.parents[1]),
            patch.dict(os.environ, {"OPENAI_API_KEY": "test-key"}),
            patch.object(sys, "argv", arguments),
            patch("generate_openai_clips.synthesize", return_value=FRAME) as synthesize,
            patch("builtins.print"),
        ):
            generate()
        synthesize.assert_called_once_with("pet", "test-key", instructions=INSTRUCTIONS)
        validate(BOOK, self.folder)


if __name__ == "__main__":
    unittest.main()
