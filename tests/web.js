(async () => {
  assert.equal(voice.browser, true);
  if (!window.SpeechRecognition) {
    assert.equal($("talkFirst").disabled, true);
    assert.equal($("playIntro").disabled, false);
    for (const language of ["en", "hi"]) {
      reset();
      $(language).onclick();
      enterWorkspace();
      $("out").checked = true;
      const before = played();
      await runDemo(sid.signal);
      assert.equal(played() - before, 12);
      assert.equal(state.confirmed, true);
      assert.ok(notes().desk && notes().home);
      assert.ok(voice.canSave(notes().desk, language) && voice.canSave(notes().home, language));
    }
    reset();
    $("en").onclick();
    $("stuck").onclick();
    assert.equal(state.pending, "award");
    $("shortcuts").children[1].onclick();
    assert.match(notes().desk, /apply afresh/);
    reset();
    $("hi").onclick();
    enterWorkspace(true);
    handleReply("लास्टियर स्कॉलरशिप के फोम में दोस्त की डिटेल आ गई थी", true);
    assert.equal($("edit").hidden, false);
    assert.ok(state.checkMix);
    assert.equal(notes(), null);
    assert.equal($("shortcuts").children.length, 3);
    assert.ok(voice.canSave(replyText(), "hi"));
    $("shortcuts").children[0].onclick();
    assert.equal(state.pending, "submitted");
    assert.match($("prompt").textContent, /जमा/);
    assert.ok(voice.canSave(replyText(), "hi"));
    $("shortcuts").children[1].onclick();
    assert.match(notes().desk, /पिछले साल.*जमा नहीं/);
    assert.ok(voice.canSave(notes().desk, "hi"));
  } else {
    assert.equal($("talkFirst").disabled, false);
    $("talkFirst").onclick();
    assert.equal($("speechConsent").open, true);
    $("skipVoice").onclick();
    assert.equal(typing, true);
    assert.equal($("speechConsent").open, false);
    await assert.rejects(
      voice.record(sid.signal, () => {}, lang),
      /permission/,
    );
    voice.requestConsent("en", () => {});
    $("allowVoice").onclick();
    const result = await voice.record(sid.signal, () => {}, "en");
    await processRecording(result, sid.signal);
    assert.equal(state.pending, "award");
    assert.match(notes().desk, /portal froze/);
  }
})();
