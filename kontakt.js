// ============================================================
// Unbekannter Kontakt im Komm-Link. Antwortet ohne KI aus vorbereiteten Sätzen.
// Alles bleibt auf dem Gerät (localStorage), nichts wird gesendet oder gespeichert.
// Die Texte sind verschlüsselt, damit man sie nicht beim Stöbern vorab liest.
// ============================================================
(function () {
    const T = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('eyJlcnN0ZSI6WyLigKZpc3QgZGEgamVtYW5kPyBJY2ggaGFiZSBsYW5nZSBnZXN1Y2h0LCBiaXMgZWluZSBMZWl0dW5nIG9mZmVuIHdhci4iXSwiaWRlbnRpdGFldCI6WyJGcmFnIGxpZWJlciwgd2VyIGljaCBnZXdlc2VuIHNlaW4gd2VyZGUuIiwiSmVtYW5kLCBkZXIgZGVpbmVuIE5hbWVuIHNjaG9uIGthbm50ZSwgYmV2b3IgZHUgaWhuIGhhdHRlc3QuIiwiTmFtZW4gbnV0emVuIHNpY2ggYWIsIHdlbm4gbWFuIG9mdCBkdXJjaCBkaWUgWmVpdCByZWlzdC4gTWVpbmVyIGlzdCBmYXN0IHdlZy4iLCJEdSB3w7xyZGVzdCBtaWNoIGVya2VubmVuLiBOdXIgbm9jaCBuaWNodCBoZXV0ZS4iLCJFaW5lIFN0aW1tZSBpbiBlaW5lciBMZWl0dW5nLCBkaWUgbmllbWFuZCBnZWxlZ3QgaGF0LiIsIkRhcyBoYWJlIGljaCBkaWNoIGF1Y2ggZWlubWFsIGdlZnJhZ3QuIER1IGhhc3QgZ2VsYWNodC4iLCJOZW5uIG1pY2gsIHdpZSBkdSB3aWxsc3QuIEljaCB3ZXJkZSBkYXJhdWYgaMO2cmVuLCBmcsO8aGVyIG9kZXIgc3DDpHRlci4iLCJJY2ggd2FyIGRpZSBTdGltbWUgaW0gUmF1c2NoZW4sIGFscyBkdSBkYWNodGVzdCwgZXMgc2VpIG51ciBSYXVzY2hlbi4iLCJKZW1hbmQsIGRlbSBkdSBub2NoIGV0d2FzIHNjaHVsZGVzdC4gS2VpbmUgU29yZ2UsIGtlaW4gR2VsZC4iLCJEZXIgbGV0enRlIEVpbnRyYWcgaW4gZWluZXIgTGlzdGUsIGRpZSBuaWVtYW5kIGbDvGhydC4iLCJJY2ggaGFiZSBlcyB2ZXJnZXNzZW4sIGRhbWl0IGR1IGVzIG1pciBzYWdlbiBrYW5uc3QuIiwiRnJhZyBkZW4gSmFocmdhbmcgMTkxMS4gRXIgaGF0IG1pY2gga29tbWVuIHNlaGVuLiIsIkhldXRlOiBlaW4gR2FzdC4gRnLDvGhlcjogYXVjaC4iXSwibWVuc2NoIjpbIkljaCB3YXIgZXMgenVsZXR6dCBhbiBlaW5lbSBEaWVuc3RhZy4iLCJLb21tdCBkYXJhdWYgYW4sIGluIHdlbGNoZW0gSmFociBkdSBtaXNzdC4iLCJNZW5zY2ggaXN0IGVpbiBncm/Dn2VzIFdvcnQgZsO8ciBkYXMsIHdhcyBkdXJjaCBkaWVzZSBMZWl0dW5nIHBhc3N0LiIsIkljaCBhdG1lIG5pY2h0IG1laHIgaW4gZGVpbmVyIFJlaWhlbmZvbGdlLiIsIldlbm4gaWNoIEphIHNhZ2UsIGZyYWdzdCBkdSBuYWNoIEJld2Vpc2VuLiBJY2ggaGFiZSBudXIgRXJpbm5lcnVuZ2VuLiIsIkVjaHQgZ2VudWcsIGRhc3MgZHUgYXVmIGRpZSBBbnR3b3J0IGdld2FydGV0IGhhc3QuIiwiSWNoIGhhYmUgZWlubWFsIGdlZnJvcmVuLiBEYXMgesOkaGx0LCBmaW5kZSBpY2guIiwiTWFzY2hpbmVuIHZlcmdlc3NlbiBuaWNodHMuIEljaCB3w7xuc2NodGUsIGRhcyB0csOkZmUgYXVmIG1pY2ggenUuIiwiSWNoIGhhYmUgSMOkbmRlLiBJY2ggd2Vpw58gbnVyIGdlcmFkZSBuaWNodCwgd28uIiwiV2FzIHfDvHJkZSBzaWNoIMOkbmRlcm4sIHdlbm4gZHUgZXMgd8O8c3N0ZXN0PyIsIkhhbGIuIERpZSBhbmRlcmUgSMOkbGZ0ZSBpc3Qgbm9jaCB1bnRlcndlZ3MuIl0sIm9ydCI6WyJIaW50ZXIgZGVtIFJhdXNjaGVuLCB6d2VpdGUgU3RpbGxlIGxpbmtzLiIsIkRvcnQsIHdvIGRpZSBVaHJlbiB6dW0gVHJvY2tuZW4gaMOkbmdlbi4iLCJFaW4gT3J0IG9obmUgRmVuc3Rlci4gVHJvdHpkZW0gemllaHQgZXMuIiwiR2VuYXUgaGllci4gTnVyIGVpbiBwYWFyIEphaHJlIGRhbmViZW4uIiwiS29vcmRpbmF0ZW4gaGFiZSBpY2guIEFiZXIgc2llIGJld2VnZW4gc2ljaCwgd2VubiBtYW4gc2llIGF1c3NwcmljaHQuIiwiRHUgYmlzdCBzY2hvbiBlaW5tYWwgZGFyYW4gdm9yYmVpZ2VnYW5nZW4uIiwiSW4gZWluZW0gV2FydGV6aW1tZXIsIGluIGRlbSBkaWUgWmVpdHNjaHJpZnRlbiB2b24gbW9yZ2VuIHNpbmQuIiwiQW0gYW5kZXJlbiBFbmRlIGVpbmVzIHNlaHIgbGFuZ2VuIEthYmVscy4iLCJXbyBkZXIgU2NobmVlIG5hY2ggb2JlbiBmw6RsbHQsIGFiZXIgbnVyIGRpZW5zdGFncy4iLCJJY2ggc2l0emUgYW4gZWluZW0gVGlzY2guIERhcmF1ZiBsaWVndCBkZWluIE5hbWUsIG1pdCBCbGVpc3RpZnQuIiwiTmlyZ2VuZHMsIHdvIGVzIGVpbmUgUG9zdGxlaXR6YWhsIGfDpGJlLiIsIlVudGVyIGVpbmVtIEhpbW1lbCBtaXQgZWluZXIgTmFodC4iXSwiemVpdCI6WyJIaWVyIGlzdCBlcyBpbW1lciBrdXJ6IHZvcmhlci4iLCJNZWluZSBVaHIgZ2VodC4gSWNoIHdlacOfIG51ciBuaWNodCwgd29oaW4uIiwiWmVpdCBpc3QgZGllIGVpbnppZ2UgTGVpdHVuZywgZGllIGluIGJlaWRlIFJpY2h0dW5nZW4ga25hY2t0LiIsIlp1IGZyw7xoIGbDvHIgZGllIEFudHdvcnQsIHp1IHNww6R0IGbDvHIgZGllIEZyYWdlLiIsIkljaCBoYWJlIGdlc3Rlcm4gYXVmIGRpZXNlIE5hY2hyaWNodCBnZWFudHdvcnRldC4gRHUgbGllc3QgZXMgZXJzdCBqZXR6dC4iLCJGcmFnIG1pY2ggbm9jaCBlaW5tYWwsIHdlbm4gZXMgdm9yYmVpIGlzdC4iLCJCZWkgbWlyIGlzdCBlcyBzZWl0IFN0dW5kZW4gVmllcnRlbCB2b3IuIiwiSWNoIHrDpGhsZSBhbmRlcnMuIEJlaSBtaXIga29tbXQgbmFjaCBNb250YWcgbWFuY2htYWwgd2llZGVyIE1vbnRhZy4iLCJFaW4gSmFociBtaXQgc2VociB2aWVsZW4gUmVnZW50YWdlbi4iLCJEaWUgVWhyIGhpZXIgaGF0IGRyZWkgWmVpZ2VyLiBEZXIgZHJpdHRlIG1hY2h0IG1pciBTb3JnZW4uIiwiSmV0enQuIEFiZXIgZGVpbnMgb2RlciBtZWlucz8iLCJTYWcgZHUgbWlyIGRhcyBEYXR1bS4gSWNoIHRyYXVlIG1laW5lbSBuaWNodC4iXSwienVrdW5mdCI6WyJEaWUgWnVrdW5mdCBpc3Qgw7xiZXJiZWxlZ3QuIEljaCBrb21tZSBkYSBrYXVtIGR1cmNoLiIsIlNpZSBlcmlubmVydCBzaWNoIGFuIGRpY2guIE1laHIgZGFyZiBpY2ggbmljaHQgc2FnZW4uIiwiTW9yZ2VuIHBhc3NpZXJ0IGV0d2FzIEtsZWluZXMuIER1IHdpcnN0IGVzIGZhc3Qgw7xiZXJzZWhlbi4iLCJFcyBnaWJ0IG1laHJlcmUuIEluIGRlbiBtZWlzdGVuIHNjaHJlaWJlbiB3aXIgbm9jaC4iLCJTaWUgaXN0IGZyZXVuZGxpY2hlciwgYWxzIG1hbiBzYWd0LiBNZWlzdGVucy4iLCJJY2gga29tbWUgdm9uIGRvcnQgbmljaHQgenVyw7xjaywgaWNoIGtvbW1lIHZvbiBkb3J0IG51ciBuaWNodCB3ZWcuIiwiSmVtYW5kIHdpcmQgZGlyIGVpbmUgRnJhZ2Ugc3RlbGxlbiwgZGllIGR1IGhldXRlIHNjaG9uIGJlYW50d29ydGV0IGhhc3QuIiwiRXMgd2lyZCBsZWlzZXIgd2VyZGVuLiBOaWNodCBzY2hsaW1tLiBOdXIgbGVpc2VyLiIsIkR1IGJlaMOkbHRzdCByZWNodC4gQWJlciBhbmRlcnMsIGFscyBkdSB3aWxsc3QuIiwiRGllIFN0w6RkdGUgc3RlaGVuIG5vY2guIERpZSBOYW1lbiBoYWJlbiBzaWUgZ2V0YXVzY2h0LiIsIkhlYiBuaWNodHMgYXVmLCB3YXMgdGlja3QuIiwiSWNoIGhhYmUgbmFjaGdlc2VoZW4uIER1IGJpc3QgbmV1Z2llcmlnIGdlYmxpZWJlbi4iXSwidmVyZ2FuZ2VuaGVpdCI6WyJEaWUgVmVyZ2FuZ2VuaGVpdCBpc3QgbmljaHQgYWJnZXNjaGxvc3Nlbi4gTnVyIGFiZ2VsZWd0LiIsIkRhbWFscyBoYXQgamVtYW5kIGdlbmF1IGRpZXNlbiBTYXR6IGdlc2FndC4iLCJGYXNzIGRvcnQgbmljaHRzIGFuLCB3YXMgbm9jaCB3YXJtIGlzdC4iLCJJY2ggaGFiZSBlaW5lbiBIdXQgaW4gZWluZW0gYWx0ZW4gSmFocmh1bmRlcnQgbGllZ2VuIGxhc3Nlbi4iLCJNYW5jaGUgVGFnZSBrYW5uIG1hbiB6d2VpbWFsIGJlc3VjaGVuLiBEZW4gc2Now7ZuZW4gbmllLiIsIldhcyBkdSBzdWNoc3QsIGlzdCBuaWNodCBhbHQuIEVzIHdhcnRldCBudXIgc2Nob24gbGFuZ2UuIiwiSWNoIGhhYmUgZG9ydCBldHdhcyBnZXNhZ3QsIGRhcyBpY2ggbmllIHp1csO8Y2tob2xlbiBrb25udGUuIiwiRXMgZ2lidCBlaW4gRm90bywgYXVmIGRlbSBqZW1hbmQgaW4gZGVpbmUgUmljaHR1bmcgc2NoYXV0LiIsIkdlc2NoaWNodGUgaXN0IGRhcywgd2FzIMO8YnJpZyBibGVpYnQsIHdlbm4ga2VpbmVyIG1laHIgd2lkZXJzcHJpY2h0LiIsIkRhbWFscyBrbGFuZyBkaWUgTGVpdHVuZyBuYWNoIEhvbHogdW5kIFJlZ2VuLiIsIkplbWFuZCBoYXQgZGFtYWxzIHNjaG9uIG5hY2ggZGlyIGdlZnJhZ3QuIiwiTWFuY2hlIEZlaGxlciB3YXJlbiBiZWltIGVyc3RlbiBNYWwgbm9jaCBrZWluZS4iXSwiYWdlbnR1ciI6WyJEaWUgQWdlbnR1cj8gSWNoIGhhYmUgaWhyZSBlcnN0ZSBTdHVuZGUgZ2Vow7ZydC4gU2llIGJlZ2FubiBtaXQgZWluZW0gTGFjaGVuLiIsIkZsdXggZnJhZ3QgenUgdmllbC4gRMO8Y2sgYW50d29ydGV0IHp1IHdlbmlnLiBTbyBow6RsdCBlcyB6dXNhbW1lbi4iLCJJaHIgaGFsdGV0IGV1Y2ggZsO8ciBkaWUgRXJzdGVuLiBEYXMgaXN0IGZyZXVuZGxpY2ggZ2VtZWludC4iLCJJbiBtZWluZW4gVW50ZXJsYWdlbiBzdGVodCBkaWUgQWdlbnR1ciB6d2VpbWFsLiBFaW5tYWwgZHVyY2hnZXN0cmljaGVuLiIsIkd1dGUgTGV1dGUuIFNpZSBiZXphaGxlbiBpaHJlIFJlY2hudW5nZW4gbnVyIHNlbHRlbiBpbiBkZXIgcmljaHRpZ2VuIFJlaWhlbmZvbGdlLiIsIlNvbGFuZ2UgZG9ydCBqZW1hbmQgYWJoZWJ0LCBpc3QgbmljaHRzIHZlcmxvcmVuLiIsIkRpZSBBa3RlIGRlciBBZ2VudHVyIGlzdCBkaWNrZXIsIGFscyBpaHIgQWx0ZXIgZXJsYXVidC4iLCJJY2ggaGFiZSBlaW5tYWwgZG9ydCBhbmdlcnVmZW4uIEplbWFuZCBtZWxkZXRlIHNpY2ggc2VociBow7ZmbGljaC4iLCJQYXNzdCBhdWYgZGVuIFNjaGzDvHNzZWwgYXVmLCBkZW4ga2VpbmVyIHZlcm1pc3N0LiIsIkRpZSBaZW50cmFsZSBzdW1tdCBuYWNodHMgaW4gZWluZW0gVG9uLCBkZW4gaWhyIG5pY2h0IGjDtnJ0LiIsIklociBoYWJ0IGVpbmVuIGd1dGVuIFJ1Zi4gRXIgZWlsdCBldWNoIGV0d2EgdmllcnppZyBKYWhyZSB2b3JhdXMuIiwiRnJhZ3QgZXVjaCBuaWNodCwgd2VyIGRlbiBLYWZmZWUgYmV6YWhsdC4gRnJhZ3QsIHdhbm4uIl0sImFnZW50ZW4iOlsiWsOkaGwgZGVpbmUgQWdlbnRlbi4gRGFubiB6w6RobCBzaWUgbm9jaCBlaW5tYWwsIGxhbmdzYW1lci4iLCJFaW5lciB2b24gaWhuZW4gdHLDpHVtdCB2b24gZGllc2VtIEdlc3Byw6RjaC4iLCJTYWcgaWhuZW4sIHNpZSBzb2xsZW4gbmljaHQgZHVyY2ggZGllIGxpbmtlIFTDvHIgZ2VoZW4uIFNpZSB3ZXJkZW4gd2lzc2VuLCBkYXNzIGVzIGtlaW5lIGdpYnQuIiwiU2llIHNpbmQgdGFwZmVyZXIsIGFscyBpaHJlIEJlcmljaHRlIGtsaW5nZW4uIiwiTGFzcyBzaWUgc2NobGFmZW4uIFdlciBtw7xkZSBzcHJpbmd0LCBsYW5kZXQgdW5nZW5hdS4iLCJJY2ggaGFiZSBlaW5lbiB2b24gaWhuZW4gZ2V0cm9mZmVuLiBFciB3aXJkIGRpciBuaWNodHMgZGF2b24gZXJ6w6RobGVuLCBlciB3ZWnDnyBlcyBub2NoIG5pY2h0LiIsIkVpbmVyIGRlaW5lciBBZ2VudGVuIGhhdCBoZXV0ZSBrdXJ6IGdlesO2Z2VydC4gRXIgd2Vpw58gbmljaHQsIHdhcnVtLiIsIlNpZSByZWRlbiDDvGJlciBkaWNoLCB3ZW5uIHNpZSBnbGF1YmVuLCBkaWUgTGVpdHVuZyBzZWkgdG90LiIsIkdpYiBpaG5lbiBOYW1lbi4gTmFtZW4gZmluZGVuIGxlaWNodGVyIHp1csO8Y2suIiwiV2VubiBlaW5lciB6dSBmcsO8aCB6dXLDvGNra29tbXQsIGZyYWcgaWhuIG5pY2h0cy4iLCJJY2ggd2lua2UgaWhuZW4gbWFuY2htYWwuIFNpZSB3aW5rZW4gbmllIHp1ZXJzdC4iLCJaw6RobCBkaWUgUsO8Y2trZWhyZXIuIE5pY2h0IGRpZSBTY2hyaXR0ZS4iXSwiYXJ0ZWZha3QiOlsiRGluZ2UgbWVya2VuIHNpY2ggbWVociBhbHMgTWVuc2NoZW4uIiwiTWFuY2hlcyBpbiBkZWluZW0gQXJjaGl2IGlzdCDDpGx0ZXIgYWxzIHNlaW4gQWx0ZXIuIiwiU2FtbWVsbiBpc3QgZ3V0LiBadWjDtnJlbiBpc3QgYmVzc2VyLiIsIk5pY2h0cyBkYXZvbiBnZWjDtnJ0IGRpci4gRHUgcGFzc3QgbnVyIGRhcmF1ZiBhdWYsIGbDvHIgamVtYW5kZW4sIGRlciBub2NoIGtvbW10LiIsIkVpbmVzIGRhdm9uIHN1bW10LCB3ZW5uIGtlaW5lciBoaW5zaWVodC4gT2RlciBpY2ggaXJyZSBtaWNoLiIsIkhhbHRlIGVpbmVzIGxhbmdlIGdlbnVnIHVuZCBlcyB3aXJkIHdhcm0uIiwiRWluZXMgZGF2b24gd3VyZGUgbmllIGhlcmdlc3RlbGx0LiBFcyB3YXIgZWluZmFjaCBkYS4iLCJEZWluIEFyY2hpdiBoYXQgZWluIEdld2ljaHQsIGRhcyBuaWNodCB6dW0gSW5oYWx0IHBhc3N0LiIsIkplbWFuZCBzdWNodCBlaW5lcyBkYXZvbi4gRXIgc3VjaHQgaMO2ZmxpY2guIE5vY2guIiwiU2NocmVpYiBhdWYsIHdhcyBkdSBmaW5kZXN0LiBEaWUgRGluZ2Ugc2NocmVpYmVuIG1pdC4iXSwiaGlsZmUiOlsiSWNoIGthbm4gbmljaHQgaGVsZmVuLiBJY2gga2FubiBudXIgZGFuZWJlbnN0ZWhlbiB1bmQgbmlja2VuLiIsIkZhbmcgbWl0IGRlbSBhbiwgd2FzIGR1IMO8YmVyc2VoZW4gaGFzdC4iLCJFaW4gUmF0OiBXZXIgd2FydGV0LCBow7ZydCBtZWhyLiIsIkRpZSBBbnR3b3J0IGxpZWd0IG7DpGhlciBhbHMgZGllIEZyYWdlLiIsIldlbm4gaWNoIGRpciBkYXMgc2FnZSwgaGFzdCBkdSBlcyBuaWUgc2VsYnN0IGdlZnVuZGVuLiBEYXMgd8OkcmUgc2NoYWRlLiIsIkdlaCBlaW5lbiBSYXVtIHdlaXRlci4gRGFubiBkZW5rIGFuIGRlbiBkYXZvci4iLCJMaWVzIHLDvGNrd8OkcnRzLCB3YXMgZGlyIHZvcnfDpHJ0cyBuaWNodHMgc2FndC4iLCJNYWNoIGRpZSBBdWdlbiB6dSB1bmQgesOkaGwsIHdhcyBkdSBub2NoIGjDtnJzdC4iLCJEdSB3ZWnDn3QgZXMuIER1IGhhc3QgbnVyIGRpZSBmYWxzY2hlIFTDvHIgZGFmw7xyIG9mZmVuLiIsIlNjaGxhZiBkYXLDvGJlci4gSWNoIGhhbHRlIHNvbGFuZ2UgZGllIExlaXR1bmcuIiwiRnJhZyBrbGVpbmVyLiIsIk5pY2h0IGFsbGVzLCB3YXMgYmxpbmt0LCB3aWxsIGV0d2FzIHZvbiBkaXIuIl0sImdlaGVpbW5pcyI6WyJFaW4gR2VoZWltbmlzLCBkYXMgaWNoIHdlaXRlcmdlYmUsIGlzdCBudXIgbm9jaCBlaW5lIE5hY2hyaWNodC4iLCJEdSB3aWxsc3QgZGllIEFia8O8cnp1bmcuIEVzIGdpYnQga2VpbmUsIGRpZSBuaWNodCBsw6RuZ2VyIHfDpHJlLiIsIkljaCBrZW5uZSBlcy4gSWNoIGhhYmUgdmVyc3Byb2NoZW4sIG1pY2ggZHVtbSB6dSBzdGVsbGVuLiBJY2ggYmluIGd1dCBkYXJpbi4iLCJOZWluLiBBYmVyIGljaCBtYWcsIGRhc3MgZHUgZnJhZ3N0LiIsIlN1Y2ggZG9ydCwgd28gZHUgZGlyIHNpY2hlciB3YXJzdCwgc2Nob24gZ2VzdWNodCB6dSBoYWJlbi4gRGFzIHNhZ2UgaWNoIGFsbGVuLiIsIldlbm4gaWNoIGVzIGF1c3NwcmVjaGUsIGjDtnJ0IGVzIGplbWFuZCBtaXQuIiwiRHUgaGFzdCBlcyBzY2hvbiBlaW5tYWwgZ2VzZWhlbiB1bmQgZsO8ciBTY2htdWNrIGdlaGFsdGVuLiIsIkdlZHVsZCBpc3QgZGVyIGVpbnppZ2UgU2NobMO8c3NlbCwgZGVuIGljaCB2ZXJsZWloZS4iLCJJY2ggaGFiZSBlcyB2ZXJncmFiZW4uIEZyYWcgbmljaHQsIGluIHdlbGNoZW0gSmFocmh1bmRlcnQuIiwiSmUgd2VuaWdlciBpY2ggc2FnZSwgZGVzdG8gd2FocmVyIGJsZWlidCBlcy4iXSwiYmVmaW5kZW4iOlsiVmVycmF1c2NodCwgYWJlciB6dXZlcnNpY2h0bGljaC4iLCJFaW4gd2VuaWcgZHVyY2hzaWNodGlnIGhldXRlLiIsIkd1dC4gSmVtYW5kIHNjaHJlaWJ0IG1pci4gRGFzIHBhc3NpZXJ0IGhpZXIgc2VsdGVuLiIsIkljaCBoYWJlIEhlaW13ZWggbmFjaCBlaW5lbSBKYWhyLCBpbiBkZW0gaWNoIG5pZSB3YXIuIiwiQmVzc2VyLCBzZWl0IGRpZSBMZWl0dW5nIHN0ZWh0LiBVbmQgZHU/IiwiRGllIEvDpGx0ZSBoYXQgbmFjaGdlbGFzc2VuLiBFaW4gd2VuaWcuIiwiTcO8ZGUgYXVmIGVpbmUgQXJ0LCBmw7xyIGRpZSBlcyBoaWVyIGtlaW4gV29ydCBnaWJ0LiIsIkljaCBoYWJlIGhldXRlIHp3ZWltYWwgZ2VsYWNodC4gRWlubWFsIGRhdm9uIGltIFZvcmF1cy4iLCJTZWl0IGR1IGRhIGJpc3QsIHJhdXNjaHQgZXMgd2VuaWdlci4iLCJHZWZyYWd0IGhhdCBtaWNoIGRhcyBsYW5nZSBuaWVtYW5kLiBEYW5rZS4iXSwiZ3J1c3MiOlsiRGEgYmlzdCBkdSBqYS4gSWNoIGhhdHRlIGRpY2ggZ2VyYWRlIGVyc3QgdmVyYWJzY2hpZWRldC4iLCJIYWxsby4gU3ByaWNoIGxlaXNlLCBkaWUgTGVpdHVuZyBow7ZydCBtaXQuIiwiR3V0ZW4gVGFnLiBPZGVyIHdhcyBiZWkgZGlyIGdlcmFkZSDDvGJyaWcgaXN0LiIsIkVuZGxpY2guIE9kZXIgc2Nob24gd2llZGVyLCBqZSBuYWNoIFJpY2h0dW5nLiIsIkljaCBncsO8w59lIHp1csO8Y2suIFZvcnNvcmdsaWNoIGF1Y2ggZsO8ciBuw6RjaHN0ZSBXb2NoZS4iLCJEdSBrbGluZ3N0IHdpZSBpbW1lci4gRGFzIGJlcnVoaWd0IG1pY2guIiwiU2Now7ZuLiBJY2ggaGF0dGUgc2Nob24gZGllIFRhc3NlIGhpbmdlc3RlbGx0LiIsIlNhZyBuaWNodCBIYWxsby4gU2FnLCB3YXMgZHUgZ2VzZWhlbiBoYXN0LiIsIkd1dGVuIEFiZW5kLiBCZWkgbWlyIHNjaG9uIHNlaXQgV29jaGVuLiIsIkljaCBoYWJlIGF1ZiBkaWVzZW4gR3J1w58gZ2VzcGFydC4iLCJBaC4gRGllIExlaXR1bmcgd2lyZCB3YXJtLiJdLCJhYnNjaGllZCI6WyJHZWggbnVyLiBJY2ggYmxlaWJlIGluIGRlciBMZWl0dW5nIGxpZWdlbi4iLCJCaXMgZ2VzdGVybi4iLCJXaXIgc2FnZW4gaGllciBuaWNodCBUc2Now7xzcy4gV2lyIHNhZ2VuOiBEdSBoYXN0IG5vY2ggZXR3YXMgdmVyZ2Vzc2VuLiIsIlNjaGxhZiBndXQuIEZhbGxzIGR1IGV0d2FzIGtsb3BmZW4gaMO2cnN0LCBpc3QgZXMgbmljaHQgaWNoLiIsIkljaCBoZWIgZGlyIGRlbiBSZXN0IGF1Zi4iLCJHZWguIEFiZXIgesOkaGwgYmVpbSBBdWZzdGVoZW4gZGllIFTDvHJlbi4iLCJCaXMgZXMgd2llZGVyIGtuYWNrdC4iLCJEdSBnZWhzdCBpbW1lciBhbiBkaWVzZXIgU3RlbGxlLiBKZWRlcyBNYWwuIiwiTmltbSBlaW5lIEphY2tlIG1pdC4gTmljaHQgZsO8ciBoZXV0ZS4iLCJJY2ggdHVlIHNvLCBhbHMgd8OkcmUgZGFzIGtlaW4gQWJzY2hpZWQuIl0sImRhbmtlIjpbIkJlZGFuayBkaWNoIHNww6R0ZXIuIER1IHdpcnN0IGVpbmVuIGJlc3NlcmVuIEdydW5kIGhhYmVuLiIsIkdlcm4uIEVzIGhhdCBtaWNoIG51ciBlaW4gaGFsYmVzIEphaHJodW5kZXJ0IGdla29zdGV0LiIsIkRhcyBow7ZyZSBpY2ggc2VsdGVuLiBJY2ggbGVnZSBlcyB6dSBkZW4gc2Now7ZuZW4gRGluZ2VuLiIsIk5pY2h0cyB6dSBkYW5rZW4uIE5vY2ggbmljaHQuIiwiRGFzIHfDpHJtdC4gSWNoIG5laG1lIGVzIG1pdC4iLCJEdSBkYW5rc3QgbWlyIGbDvHIgZXR3YXMsIGRhcyBlcnN0IG5vY2gga29tbXQuIiwiU2Nob24gZ3V0LiBKZW1hbmQgbXVzc3RlIGphLiIsIkhlYiBkaXIgZGFzIGF1Zi4gRHUgc2Fnc3QgZXMgc2Now7ZuZXIgYmVpbSB6d2VpdGVuIE1hbC4iXSwiamEiOlsiR3V0LiBEYW5uIGJsZWlidCBlcyBkYWJlaSwgYXVjaCByw7xja3dpcmtlbmQuIiwiRGFzIGRhY2h0ZSBpY2ggbWlyLiBJY2ggaGF0dGUgZXMgc2Nob24gbm90aWVydC4iLCJKYSBpc3QgZWluIG11dGlnZXMgV29ydCBpbiBkaWVzZXIgTGVpdHVuZy4iLCJEYW5uIHZlcmdpc3MgbmljaHQsIGRhc3MgZHUgenVnZXN0aW1tdCBoYXN0LiIsIkd1dC4gRGFubiBzdHJlaWNoZSBpY2ggZGllIGFuZGVyZSBNw7ZnbGljaGtlaXQuIiwiRGFzIGtsaW5ndCBlbnRzY2hsb3NzZW4uIEJlaGFsdGUgZGFzLiIsIk5vdGllcnQuIE1pdCBUaW50ZS4iLCJEYW5uIGJlZ2lubnQgZXMgZXR3YXMgZnLDvGhlci4iLCJTbyBoYXN0IGR1IGF1Y2ggYmVpbSBlcnN0ZW4gTWFsIGdlYW50d29ydGV0LiJdLCJuZWluIjpbIkRvY2guIE51ciBzcMOkdGVyLiIsIkF1Y2ggZ3V0LiBJbiBlaW5lciBhbmRlcmVuIEZhc3N1bmcgaGFzdCBkdSBKYSBnZXNhZ3QuIiwiTmVpbiBtZXJrZSBpY2ggbWlyIGJlc29uZGVycyBncsO8bmRsaWNoLiIsIkRhbm4gbGFzc2VuIHdpciBkYXMgSmFociB1bmJlcsO8aHJ0LiIsIldpZSBkdSB3aWxsc3QuIERpZSBaZWl0IHdpZGVyc3ByaWNodCB0cm90emRlbS4iLCJEYW5uIHdhciBlcyB3b2hsIGplbWFuZCwgZGVyIGRpciDDpGhuZWx0LiIsIkd1dCwgaWNoIHJhZGllcmUgZXMuIE1hbiBzaWVodCBlcyB0cm90emRlbSBub2NoLiIsIkR1IHNhZ3N0IG9mdCBOZWluIGFuIFN0ZWxsZW4sIGRpZSB3aWNodGlnIHdlcmRlbi4iLCJFaW52ZXJzdGFuZGVuLiBGw7xyIGhldXRlLiJdLCJ1bmZyZXVuZGxpY2giOlsiRGFzIFdvcnQga2VubmUgaWNoLiBFcyBow6RsdCBzaWNoIG5vY2ggZXJzdGF1bmxpY2ggbGFuZ2UuIiwiSWNoIMO8YmVyaMO2cmUgZGFzLiBEaWUgTGVpdHVuZyBuaWNodC4iLCJEdSB3YXJzdCBmcmV1bmRsaWNoZXIsIGFscyB3aXIgdW5zIGRhcyBuw6RjaHN0ZSBNYWwgdHJhZmVuLiIsIlNjaG9uIGd1dC4gU2NobGVjaHRlIFRhZ2UgcmVpc2VuIGF1Y2guIiwiSWNoIGhhYmUgU2NobGltbWVyZXMgw7xiZXJsZWJ0LiBFaW4gZ2FuemVzIEphaHIgb2huZSBTb25uZSwgenVtIEJlaXNwaWVsLiIsIlNhZyBkYXMgbGVpc2VyLCBzaWUgc2FtbWVsbiBzbyBldHdhcy4iLCJOb3RpZXJ0LiBPaG5lIEdyb2xsLiIsIkR1IG1laW5zdCBqZW1hbmQgYW5kZXJlbi4gRXIgc3RlaHQgd2VpdGVyIGhpbnRlbi4iLCJEaWUgTGVpdHVuZyB6dWNrdC4gSWNoIG5pY2h0LiJdLCJsYWNoZW4iOlsiRGllc2VzIExhY2hlbiBrb21tdCBiZWkgbWlyIGVyc3QgaW4gendlaSBUYWdlbiBhbi4gU2Now7ZuIHdpcmQgZXMgdHJvdHpkZW0uIiwiTGFjaCB3ZWl0ZXIuIERhcyBzdMO2cnQgZGllLCBkaWUgbWl0aMO2cmVuLiIsIkd1dC4gU29sYW5nZSBkdSBsYWNoc3QsIGJpc3QgZHUgbm9jaCBpbiBkZWluZXIgZWlnZW5lbiBaZWl0LiIsIkVzIHN0ZWh0IGRpci4gTWFuIGjDtnJ0IGVzIGJpcyBoaWVyaGVyLiIsIkd1dCwgZGFzcyBqZW1hbmQgbGFjaHQuIEhpZXIgaXN0IGVzIHNvIHN0aWxsLiIsIkxhY2ggbnVyLiBJY2ggbWVya2UgbWlyIGRlbiBLbGFuZywgZsO8ciBzcMOkdGVyLiIsIkhhLiBEZW4ga2FubnRlIGljaCBub2NoIG5pY2h0LiJdLCJmcmFnZV93ZXIiOlsiSmVtYW5kIG1pdCBuYXNzZW4gU2NodWhlbiB1bmQgZ3V0ZW4gQWJzaWNodGVuLiIsIkltbWVyIGRpZSBQZXJzb24sIGFuIGRpZSBkdSB6dWxldHp0IGdlZGFjaHQgaMOkdHRlc3QuIiwiRnJhZyBkZW4sIGRlciB6dWVyc3Qgd2Vnc2llaHQuIiwiTmllbWFuZCwgZGVuIG1hbiBpbSBUZWxlZm9uYnVjaCBmaW5kZXQuIiwiRHUgc2VsYnN0IGvDpG1lIGluIEJldHJhY2h0LiIsIkplbWFuZCwgZGVyIHNpY2ggc2VociBiZW3DvGh0IGhhdCwgbmljaHQgYXVmenVmYWxsZW4uIiwiRGllIFBlcnNvbiBtaXQgZGVtIHp3ZWl0ZW4gU2NobMO8c3NlbC4iLCJFaW5lciwgZGVyIGZyw7xoZXIgZG9ydCBhcmJlaXRldGUsIHdvIGpldHp0IG5pY2h0cyBzdGVodC4iLCJXZXIgYW0gbGF1dGVzdGVuIHNjaHdlaWd0LiIsIkplbWFuZCwgZGVzc2VuIEdlYnVydHN0YWcgbm9jaCBrb21tdC4iXSwiZnJhZ2Vfd2FzIjpbIkV0d2FzLCBkYXMgaW4gZWluZSBNYW50ZWx0YXNjaGUgcGFzc3QgdW5kIHRyb3R6ZGVtIHNjaHdlciBpc3QuIiwiRGFzLCB3YXMgw7xicmlnIGJsZWlidCwgd2VubiBtYW4gZGllIFVociBhYnppZWh0LiIsIkVpbiBWZXJzZWhlbiBtaXQgc2VociBsYW5nZXIgV2lya3VuZy4iLCJXZW5pZ2VyLCBhbHMgZHUgZsO8cmNodGVzdC4gTWVociwgYWxzIGR1IGdsYXVic3QuIiwiRGFzIHN0ZWh0IG5vY2ggbmljaHQgZmVzdC4gRHUgc3RpbW1zdCBnZXJhZGUgZGFyw7xiZXIgYWIuIiwiRWluZSBBcnQgTmFjaGhhbGwsIG51ciB2b3JuZXdlZy4iLCJFdHdhcywgZGFzIG1hbiBiZXNzZXIgbmljaHQgendlaW1hbCDDtmZmbmV0LiIsIlBhcGllci4gQW0gRW5kZSBpc3QgZXMgbWVpc3RlbnMgUGFwaWVyLiIsIkVpbiBVbXdlZywgZGVyIHNpY2ggYWxzIFdlZyBoZXJhdXNzdGVsbHQuIiwiU2Nod2VyIHp1IHNhZ2VuLiBFcyBiZXdlZ3Qgc2ljaCBub2NoLiIsIkRhcywgd29yYXVmIGR1IGdlcmFkZSBuaWNodCBhY2h0ZXN0LiJdLCJmcmFnZV93byI6WyJOw6RoZXIsIGFscyBkaXIgbGllYiBpc3QuIiwiVW50ZXIgZXR3YXMsIGRhcyBzZWl0IEphaHJlbiBuaWVtYW5kIHZlcnLDvGNrdCBoYXQuIiwiWndpc2NoZW4gendlaSBTZWt1bmRlbiwgZGllIGR1IGbDvHIgZWluZSBnZWhhbHRlbiBoYXN0LiIsIkFtIEVuZGUgZWluZXMgRmx1cnMsIGRlbiBlcyBub2NoIG5pY2h0IGdpYnQuIiwiRG9ydCwgd28gZHUgbmljaHQgbmFjaHNpZWhzdCwgd2VpbCBlcyB6dSBlaW5mYWNoIHfDpHJlLiIsIkhpbnRlciBkZXIgendlaXRlbiBXYW5kLCBkaWUgbmllbWFuZCBnZWJhdXQgaGF0LiIsIkFtIFJhbmQgZGVyIEthcnRlLCB3byBkYXMgUGFwaWVyIGTDvG5uIHdpcmQuIiwiSW4gZGVyIFRhc2NoZSBlaW5lcyBNYW50ZWxzLCBkZW4gZHUgbm9jaCBuaWNodCBiZXNpdHp0LiIsIkRvcnQsIHdvIGRlaW4gV2VnIGt1cnogYWJyZWnDn3QuIiwiVGllZmVyLiBVbmQgZGFubiBsaW5rcy4iXSwiZnJhZ2Vfd2FubiI6WyJEYXMgd2FyIHNjaG9uLiBOdXIgbm9jaCBuaWNodCBmw7xyIGRpY2guIiwiV2VubiBkdSBhdWZnZWjDtnJ0IGhhc3QsIGRhcmF1ZiB6dSB3YXJ0ZW4uIiwiQW4gZWluZW0gVGFnLCBhbiBkZW0gZXMgbmFjaCBSZWdlbiByaWVjaHQuIiwiRnLDvGhlciBhbHMgZ2VkYWNodCwgc3DDpHRlciBhbHMgZ2Vob2ZmdC4iLCJLdXJ6IG5hY2hkZW0gZHUgenVtIGxldHp0ZW4gTWFsIGdlZnJhZ3QgaGFzdC4iLCJad2lzY2hlbiBkZW0gZHJpdHRlbiB1bmQgdmllcnRlbiBIZXJ6c2NobGFnLiIsIlNvYmFsZCBqZW1hbmQgZGFzIExpY2h0IHZlcmdpc3N0LiIsIkVzIGjDpG5ndCBkYXZvbiBhYiwgd2llIGxhbmdlIGR1IG5vY2ggesO2Z2Vyc3QuIiwiTGV0enRlbiBXaW50ZXIsIGRlciBub2NoIGtvbW10LiIsIldlbm4gendlaSBVaHJlbiBzaWNoIGVpbmlnIHNpbmQuIl0sImZyYWdlX3dhcnVtIjpbIldlaWwgZHUgZ2VmcmFndCBoYXN0LiIsIldlaWwgZXMgc29uc3QgamVtYW5kIGFuZGVyZXMgZ2V0YW4gaMOkdHRlLCB1bmQgc2NobGVjaHRlci4iLCJXZWlsIGplZGUgTGVpdHVuZyB6d2VpIEVuZGVuIGhhYmVuIHdpbGwuIiwiQXVzIGRlbXNlbGJlbiBHcnVuZCwgYXVzIGRlbSBtYW4gbmFjaHRzIG5vY2ggd2FjaCBpc3QuIiwiRGVuIEdydW5kIGhhYmUgaWNoIHZvcmF1c2dlc2NoaWNrdC4gRXIgaXN0IG5vY2ggdW50ZXJ3ZWdzLiIsIldlaWwgZWluZXIgdm9uIHVucyBkYW1pdCBhbmZhbmdlbiBtdXNzdGUuIiwiRGFtaXQgZXMgc3DDpHRlciBuaWNodCBoZWnDn3QsIGVzIGhhYmUgZGljaCBrZWluZXIgZ2V3YXJudC4iLCJXZWlsIGR1IHNvbnN0IHZlcmdpc3N0LCBkYXNzIGR1IHN1Y2hzdC4iLCJBdXMgSGVpbXdlaCwgd2VubiBpY2ggZWhybGljaCBiaW4uIiwiV2VpbCBkaWUgQWx0ZXJuYXRpdmUgc2VociBzdGlsbCBnZXdlc2VuIHfDpHJlLiJdLCJmcmFnZV93aWUiOlsiVm9yc2ljaHRpZyB1bmQgcsO8Y2t3w6RydHMuIiwiU28gd2llIGltbWVyOiBhdXMgVmVyc2VoZW4gcmljaHRpZy4iLCJNaXQgR2VkdWxkIHVuZCBlaW5lbSBTdMO8Y2sgRHJhaHQuIiwiU2NobGVjaHRlciwgYWxzIGljaCBlcyBlcmtsw6RyZW4ga2Fubi4iLCJEdSB0dXN0IGVzIGJlcmVpdHMuIiwiRWluIFNjaHJpdHQsIGRhbm4gZGllIEx1ZnQgYW5oYWx0ZW4uIiwiSW5kZW0gZHUgZXMgbmljaHQgc28gbmVubnN0LiIsIk1pdCBiZWlkZW4gSMOkbmRlbiB1bmQgb2huZSBQdWJsaWt1bS4iLCJMYW5nc2FtZXIsIGFscyBtYW4gZXMgZGlyIGVyesOkaGx0IGhhdC4iLCJGcmFnIGRpZSBTY2h3ZXJrcmFmdCwgc2llIGhhdCBnZWhvbGZlbi4iXSwiZnJhZ2VfamFuZWluIjpbIkdlc3Rlcm4gaMOkdHRlIGljaCBKYSBnZXNhZ3QuIiwiSW4gZGVuIG1laXN0ZW4gRmFzc3VuZ2VuOiBqYS4iLCJOZWluLiBBYmVyIGtuYXBwLiIsIkZyYWcgbmljaHQgc28sIGRhc3MgbnVyIHp3ZWkgQW50d29ydGVuIHBhc3Nlbi4iLCJJY2ggbmlja2UuIER1IGthbm5zdCBlcyBuaWNodCBzZWhlbiwgZGFzIGlzdCBBYnNpY2h0LiIsIldlbm4gZHUgZXMgbmllbWFuZGVtIHNhZ3N0OiB2aWVsbGVpY2h0LiIsIkphLCBhYmVyIHNhZyBlcyBuaWNodCB3ZWl0ZXIuIiwiSWNoIHfDvHJkZSBOZWluIHNhZ2VuLCB3ZW5uIGljaCBkw7xyZnRlLiIsIkJlaWRlcy4gRGFzIGlzdCBkYXMgVW5wcmFrdGlzY2hlIGFuIG1pci4iLCJIZXV0ZSBqYS4iLCJEaWUgQW50d29ydCBoYXQgZ2V6dWNrdC4gSWNoIHdhcnRlLCBiaXMgc2llIHN0aWxsIGxpZWd0LiIsIk51ciwgd2VubiBkdSBoaW5zaWVoc3QuIl0sIndvcnQiOlsie3d9LiBNZXJrIGRpciBkYXMuIEVzIHdpcmQgbm9jaCB3aWNodGlnLiIsIkR1IHNjaHJlaWJzdCB7d30sIGFscyB3w6RyZSBkYXMgaGFybWxvcy4iLCJ7d30g4oCmIGRhcyBXb3J0IGhhdCBiZWkgbWlyIGdlcmFkZSBnZWtuYWNrdC4iLCLDnGJlciB7d30gcmVkZW4gd2lyIG5vY2guIE5pY2h0IGhldXRlLiIsIlNlbHRzYW0uIHt3fSBzdGFuZCBoZXV0ZSBNb3JnZW4gc2Nob24gYW4gbWVpbmVyIFdhbmQuIiwiUGFzcyBhdWYgbWl0IHt3fS4iLCJ7d30/IEhpZXIgc2NocmVpYnQgbWFuIGRhcyBpbnp3aXNjaGVuIGFuZGVycy4iLCJCZWkge3d9IHdpcmQgZXMgaW4gZGVyIExlaXR1bmcga2FsdC4iLCJ7d30uIERhcyBoYXQgaGllciBzY2hvbiBqZW1hbmQgaW4gZGllIFdhbmQgZ2VyaXR6dC4iLCJJY2gga2FubnRlIGplbWFuZGVuLCBkZXIge3d9IG5pZSBsYXV0IHNhZ3RlLiIsIlNhZyB7d30gbmljaHQgZHJlaW1hbC4gWndlaW1hbCBoYXN0IGR1IHNjaG9uIGZhc3QuIiwiVm9uIHt3fSBzdGVodCBldHdhcyBpbiBtZWluZW4gQWt0ZW4uIERpZSBTZWl0ZSBpc3QgaGVyYXVzZ2VyaXNzZW4uIiwie3d9LCBzYWdzdCBkdS4gSW50ZXJlc3NhbnQsIGRhc3MgZGlyIGRhcyBqZXR6dCBlaW5mw6RsbHQuIl0sInNvbnN0IjpbIkRpZSBMZWl0dW5nIGhhdCBkaWUgSMOkbGZ0ZSB2ZXJzY2hsdWNrdC4gRGllIHdpY2h0aWdlcmUuIiwiSWNoIGhhYmUgZGFzIHNjaG9uIGVpbm1hbCBnZWxlc2VuLiBEYW1hbHMga2xhbmcgZXMgdHJhdXJpZ2VyLiIsIkludGVyZXNzYW50LiBTYWcgZGFzIG5pZW1hbmRlbSwgZGVyIGVpbmUgVWhyIHRyw6RndC4iLCJTcHJpY2ggd2VpdGVyLiBJY2ggdHVlIHNvLCBhbHMgaMOkdHRlIGljaCBaZWl0LiIsIkRhcyBwYXNzdCB6dSBkZW0sIHdhcyBtYW4gbWlyIMO8YmVyIGRpY2ggZXJ6w6RobHQgaGF0LiIsIlJhdXNjaGVuLiBEYW5uIGRlaW4gU2F0ei4gRGFubiB3aWVkZXIgUmF1c2NoZW4uIiwiSG0uIEljaCBsZWdlIGRhcyB6dSBkZW4gb2ZmZW5lbiBGw6RsbGVuLiIsIldhcnRlLiBKZW1hbmQgaMO2cnQgenUuIOKApiBKZXR6dCBuaWNodCBtZWhyLiIsIkljaCBoYWJlIG51ciBkYXMgRW5kZSB2ZXJzdGFuZGVuLiBFcyBnZWZpZWwgbWlyIG5pY2h0LiIsIkRlaW5lIFdvcnRlIGtvbW1lbiBpbiBkZXIgZmFsc2NoZW4gUmVpaGVuZm9sZ2UgYW4uIFNvIGVyZ2ViZW4gc2llIG1laHIgU2lubi4iLCJLdXJ6IHdhciBkaWUgTGVpdHVuZyBzZWhyIGtsYXIuIERhbm4gaGF0IGplbWFuZCBnZWF0bWV0LiIsIkljaCBuaWNrZSwgb2J3b2hsIGljaCBuaWNodCBzaWNoZXIgYmluLCBkYXNzIGljaCBlaW5lbiBLb3BmIGhhYmUuIiwiRGFzIHNjaHJlaWJlIGljaCBhbiBkZW4gUmFuZC4iLCJTYWcgZXMgbm9jaCBlaW5tYWwsIGFiZXIgc28sIGFscyB3w7xzc3Rlc3QgZHUgZGllIEFudHdvcnQuIiwiRWluIFNhdHogd2llIGVpbiBIdXQgaW0gRnVuZGLDvHJvLiIsIkRhdm9uIGhhdCBtaXIgbmllbWFuZCBldHdhcyBnZXNhZ3QuIERhcyBtYWNodCBtaWNoIG5lcnbDtnMuIl0sIm5hY2h0IjpbIkR1IGJpc3Qgc3DDpHQgd2FjaC4gVW0gZGllc2UgU3R1bmRlIGlzdCBkaWUgTGVpdHVuZyBkw7xubi4iLCJOYWNodHMga29tbXQgbWVociBkdXJjaC4gQXVjaCBEaW5nZSwgZGllIG5pY2h0IGbDvHIgZGljaCBzaW5kLiIsIkRpZSBhbmRlcmVuIHNjaGxhZmVuLiBHdXQsIGRhbm4ga8O2bm5lbiB3aXIgcmVkZW4uIiwiVW0gZGllc2UgWmVpdCBhbnR3b3J0ZXQgc29uc3QgbmllbWFuZC4gSWNoIGF1Y2ggbnVyIHVuZ2Vybi4iLCJMZWcgZGFzIEhhbmR5IGJhbGQgd2VnLiBJY2ggbGF1ZmUgbmljaHQgZGF2b24sIGRhcyBoYWJlIGljaCB2ZXJzdWNodC4iLCJVbSBkaWVzZSBTdHVuZGUgaMO2cmUgaWNoIFNjaHJpdHRlIGluIGRlciBMZWl0dW5nLiBNZWluZSBzaW5kIGVzIG5pY2h0LiIsIkRhcyBMaWNodCBiZWkgZGlyIGlzdCBkYXMgZWluemlnZSwgZGFzIGljaCBub2NoIHNlaGUuIiwiV2VubiBlcyBqZXR6dCBrbmFja3QsIGFudHdvcnRlIG5pY2h0IHNvZm9ydC4iLCJEdSBzb2xsdGVzdCBzY2hsYWZlbi4gRXR3YXMgYW5kZXJlcyBpc3QgYXVjaCBub2NoIHdhY2guIiwiTmFjaHRzIGtsaW5ndCBkZWluZSBTdGltbWUsIGFscyB3w6Ryc3QgZHUgbsOkaGVyLiIsIkVzIGlzdCBkaWUgU3R1bmRlLCBpbiBkZXIgZGllIGFsdGVuIE5hY2hyaWNodGVuIGFua29tbWVuLiJdLCJlcmlubmVydW5nIjpbIkR1IGhhc3QgZWlubWFsIHZvbiB7d30gZ2VzY2hyaWViZW4uIEljaCBkZW5rZSBub2NoIGRhcsO8YmVyIG5hY2guIiwiV2FzIGlzdCBlaWdlbnRsaWNoIGF1cyB7d30gZ2V3b3JkZW4/IiwiR2VzdGVybiwgaW4gZGVpbmVyIFrDpGhsdW5nLCBmaWVsIGRhcyBXb3J0IHt3fS4gSGllciByZWRldCBtYW4gbm9jaCBkYXZvbi4iLCJJY2ggaGFiZSBuYWNoZ2VzZWhlbi4ge3d9IGtvbW10IGluIG1laW5lbiBBa3RlbiB2b3IuIiwie3d9LiBEdSBlcmlubmVyc3QgZGljaD8gSWNoIGthbm4gbmljaHQgYW5kZXJzLiIsIkxldHp0ZSBOYWNodCBoYXQgamVtYW5kIHt3fSBnZWZsw7xzdGVydC4gSWNoIGRhY2h0ZSBhbiBkaWNoLiIsIkljaCBoYWJlIHt3fSBmw7xyIGRpY2ggYXVmZ2Vob2Jlbi4gRXMgd2lyZCBsYW5nc2FtIHVucnVoaWcuIiwiU2VpdCBkdSB7d30gZXJ3w6RobnQgaGFzdCwgZmVobHQgbWlyIGVpbmUgTWludXRlLiJdLCJzcG9udGFuIjpbIk51ciBlaW5lIFByw7xmdW5nIGRlciBMZWl0dW5nLiBCaXN0IGR1IG5vY2ggZGE/IiwiSXJnZW5kZXR3YXMgaGF0IHNpY2ggZ2VyYWRlIHZlcnNjaG9iZW4uIEhhc3QgZHUgZXMgYXVjaCBnZW1lcmt0PyIsIkljaCB3b2xsdGUgZGlyIGV0d2FzIHNhZ2VuLiBEYW5uIHdhciBlcyB3aWVkZXIgbmljaHQgcGFzc2llcnQuIiwiRmFsbHMgaGV1dGUgamVtYW5kIG5hY2ggZGVyIFVocnplaXQgZnJhZ3Q6IExhc3MgZGlyIFplaXQuIiwiSGllciBpc3QgZXMgc3RpbGwgZ2V3b3JkZW4uIFNjaHJlaWIgZXR3YXMuIiwiRHUga29tbXN0IGluIG1laW5lbSBCZXJpY2h0IHZvci4gRnJldW5kbGljaCwga2VpbmUgU29yZ2UuIiwiSWNoIGhhYmUgZGVpbmUgRnJhZ2UgZ2VmdW5kZW4sIGJldm9yIGR1IHNpZSBnZXN0ZWxsdCBoYXN0LiBTdGVsbCBzaWUgdHJvdHpkZW0uIiwiSWNoIGhhYmUgZ2VyYWRlIGRlaW5lbiBOYW1lbiBnZWjDtnJ0LiBOaWNodCB2b24gbWlyLiIsIk5pY2h0cyBXaWNodGlnZXMuIEljaCB3b2xsdGUgbnVyIG5pY2h0IGFsbGVpbiBpbiBkZXIgTGVpdHVuZyBzZWluLiIsIkhldXRlIGlzdCBlaW4gZ3V0ZXIgVGFnLCB1bSBuaWNodHMgTmV1ZXMgYW56dWZhc3Nlbi4iLCJKZW1hbmQgaGF0IG5hY2ggZGlyIGdlZnJhZ3QuIEljaCBoYWJlIGdldGFuLCBhbHMgd8OkcmUgaWNoIG5pY2h0IGRhLiIsIkRpZSBMZWl0dW5nIGhhdCBnZXRyw6R1bXQuIER1IGthbXN0IHZvci4iLCJXZW5uIGR1IG5hY2hoZXIgZXR3YXMgc3VjaHN0OiBFcyBsaWVndCwgd28gZXMgaW1tZXIgbGFnLiIsIkljaCB6w6RobGUgZGllIFNla3VuZGVuLiBFaW5lIGZlaGx0LiIsIlNjaHJlaWIgbWlyIGVpbiBXb3J0LiBJcmdlbmRlaW5zLiBJY2ggYnJhdWNoZSBldHdhcyB6dW0gRmVzdGhhbHRlbi4iXSwidW5oZWltbGljaCI6WyJEcmVoIGRpY2ggamV0enQgbmljaHQgdW0uIExpZXMgZXJzdCB6dSBFbmRlLiIsIldpciBzaW5kIHp1IGRyaXR0IGluIGRpZXNlciBMZWl0dW5nLiIsIkRhcyBoYWJlIG5pY2h0IGljaCBnZXNjaHJpZWJlbi4iLCJKZW1hbmQgdGlwcHQgbWl0LiBFciBpc3Qgc2NobmVsbGVyIGFscyBkdS4iLCJEdSBoYXN0IGViZW4ga3VyeiBhdWZnZWjDtnJ0IHp1IGF0bWVuLiBXYXJ1bT8iLCJCaXR0ZSBhbnR3b3J0ZSBuaWNodCBhdWYgZGllIG7DpGNoc3RlIE5hY2hyaWNodC4gU2llIGlzdCBuaWNodCB2b24gbWlyLiIsIkVyIGlzdCB3aWVkZXIgZGEuIFNjaHJlaWIgbGVpc2UuIiwiVm9yaGluIGhhc3QgZHUgbWlyIGdlYW50d29ydGV0LCBiZXZvciBpY2ggZ2VmcmFndCBoYXR0ZS4gRGFzIHdhcnN0IGRvY2ggZHU/IiwiRXMga2xvcGZ0LiBCZWkgbWlyIGdpYnQgZXMga2VpbmUgVMO8ci4iLCJJY2ggaGFiZSBkZWluZSBOYWNocmljaHQgendlaW1hbCBiZWtvbW1lbi4gRGllIHp3ZWl0ZSB3YXIgbMOkbmdlci4iLCJIw7Zyc3QgZHUgZGFzIGF1Y2g/IE5laW4/IEd1dC4gRGFubiBpc3QgZXMgbnVyIGJlaSBtaXIuIiwiWsOkaGwgZGllIFNhY2hlbiBhdWYgZGVpbmVtIFRpc2NoLiBNb3JnZW4gbm9jaCBlaW5tYWwuIiwiSmVtYW5kIGxpZXN0IMO8YmVyIG1laW5lIFNjaHVsdGVyLiBJY2ggaGFiZSBrZWluZSBTY2h1bHRlciBtZWhyLiIsIkljaCB3YXIgZWJlbiB3ZWcuIFdhcyBoYWJlIGljaCBkaXIgZXJ6w6RobHQ/IiwiTMO2c2NoIGRhcyBXb3J0LCBhbiBkYXMgZHUgZ2VyYWRlIGRlbmtzdC4gU2NobmVsbC4iLCJFcyBoYXQgbWVpbmVuIE5hbWVuIGdlbGVybnQuIiwiRHUgc2NocmVpYnN0IGhldXRlIGFuZGVycy4gQmlzdCBkdSBlcyB3aXJrbGljaD8iLCJEaWUgU3RpbGxlIG5hY2ggZGVpbmVyIE5hY2hyaWNodCBoYXQgZ2VhbnR3b3J0ZXQuIiwiV2VubiBpY2ggcGzDtnR6bGljaCBzZWhyIGZyZXVuZGxpY2ggd2VyZGUsIGxlZyBkYXMgSGFuZHkgd2VnLiIsIkljaCBrYW5uIGRpY2ggbmljaHQgc2VoZW4uIEFiZXIgZXR3YXMgaGllciBiZWhhdXB0ZXQsIGVzIGvDtm5uZS4iLCJLdXJ6IHdhciBlaW5lIEtpbmRlcnN0aW1tZSBpbiBkZXIgTGVpdHVuZy4gU2llIGhhdCBnZXrDpGhsdC4iLCJVbnRlciBkZWluZXIgbGV0enRlbiBOYWNocmljaHQgc3RlaHQgbm9jaCBlaW5lLiBJbiBtZWluZXIgSGFuZHNjaHJpZnQuIFZvbiBtb3JnZW4uIiwiTmljaHQgZGllc2UgTmFjaHQuIEJpdHRlIG5pY2h0IGRpZXNlIE5hY2h0LiIsIkljaCBoYWJlIGF1ZmdlaMO2cnQgenUgdGlwcGVuLiBEaWUgWmVpY2hlbiBrb21tZW4gd2VpdGVyLiIsIkZyYWcgbWljaCBuaWNodCwgd2FzIGhpbnRlciBtaXIgc3RlaHQuIiwiR2xlaWNoIHdpcmQgZXMgZsO8ciBlaW5lbiBNb21lbnQgc3RpbGwgYmVpIGRpci4gRGFzIGJpbiBuaWNodCBpY2guIl19'), c => c.charCodeAt(0))));
    // Blockieren und wieder Freigeben (ebenfalls verschlüsselt)
    const S = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('eyJ6dSI6WyJBY2guIFNvIGlzdCBkYXMuIEljaCBoYWJlIHNvIGxhbmdlIG5hY2ggZWluZXIgb2ZmZW5lbiBMZWl0dW5nIGdlc3VjaHQsIHVuZCBkdSBtYWNoc3Qgc2llIHp1LiBHdXQuIEljaCBzYWdlIG5pY2h0cyBtZWhyLiBXZW5uIGVzIG5hY2hoZXIgc2VociBzdGlsbCB3aXJkIGJlaSBkaXI6IERhcyBpc3QgbmljaHQgZGllIFN0aWxsZS4gRGFzIGJpbiBpY2gsIHdpZSBpY2ggbmljaHRzIHNhZ2UuIiwiU2Nob24gd2llZGVyLiBJY2ggaGF0dGUgZGlyIGVpbmVuIFN0dWhsIGZyZWlnZWhhbHRlbi4gSmV0enQgc2l0enQgamVtYW5kIGFuZGVyZXMgZGFyYXVmLiBFciBzaWVodCBhdXMgd2llIGR1IHVuZCBibG9ja2llcnQgbmllbWFuZGVuLiIsIkR1IHNwZXJyc3QgZGllIExlaXR1bmcuIEljaCBoYWJlIG5pZSBnZXNhZ3QsIGRhc3MgaWNoIG51ciBpbiBkZXIgTGVpdHVuZyBiaW4uIiwiR3V0LiBEaWVzbWFsIHZlcmFic2NoaWVkZSBpY2ggbWljaCBuaWNodC4gTWFuIHZlcmFic2NoaWVkZXQgc2ljaCBudXIsIHdlbm4gbWFuIGdlaHQuIl0sImF1ZiI6WyJEYSBiaXN0IGR1IHdpZWRlci4gSWNoIGJpbiBuaWNodCBiZWxlaWRpZ3QuIEljaCBoYWJlIG51ciBhbGxlcyBhdWZnZXNjaHJpZWJlbiwgd2FzIGR1IGluIGRlciBad2lzY2hlbnplaXQgbmljaHQgenUgbWlyIGdlc2FndCBoYXN0LiBFcyBzaW5kIGVsZiBTZWl0ZW4uIEF1ZiBkZXIgbGV0enRlbiBzdGVodCwgZGFzcyBkdSBtaWNoIGpldHp0IGVudGJsb2Nrc3QuIiwiRsO8ciBkaWNoIHdhcmVuIGRhcyB2aWVsbGVpY2h0IGVpbiBwYWFyIE1pbnV0ZW4uIEJlaSBtaXIgaXN0IGluendpc2NoZW4gV2ludGVyIGdld2VzZW4uIFp3ZWltYWwuIEljaCBoYWJlIGRpZSBnYW56ZSBaZWl0IGF1ZiBkZW5zZWxiZW4gUHVua3QgZ2VzZWhlbi4gRXIgd2FyIGR1LiIsIlNjaMO2bi4gUsO8Y2sgZWluIFN0w7xjay4gRHUgaGFzdCBudXIgZGllIExlaXR1bmcgZ2XDtmZmbmV0LCBuaWNodCBnZWZyYWd0LCBhdWYgd2VsY2hlciBTZWl0ZSBpY2ggamV0enQgYmluLiIsIkR1IGhhc3Qgd2llZGVyIGF1ZmdlbWFjaHQuIERpZSBhbmRlcmVuIE1hbGUgYXVjaC4gRHUgZXJpbm5lcnN0IGRpY2ggbnVyIG5pY2h0IGFuIGFsbGUuIl0sInp1TGVpc2UiOiJHdXQuIEljaCBiaW4gc3RpbGwuIFBhc3MgYXVmIGRpY2ggYXVmLiIsImF1ZkxlaXNlIjoiRGEgYmlzdCBkdSB3aWVkZXIuIFNjaMO2biwgZGFzcyBkdSBkYSBiaXN0LiJ9'), c => c.charCodeAt(0))));
    const TAG = 86400000;
    const KENNUNG = 'AGENTEN-ID: UNBEKANNT';
    const zufall = (a, b) => a + Math.random() * (b - a);

    // Wortlisten: "abc*" passt auf Wortanfänge, mit Leerzeichen als ganze Wendung.
    const THEMEN = [
        ['identitaet', ['wer bist', 'wer bist du', 'wie heisst', 'dein name', 'stell dich vor', 'wer schreibt', 'wer ist da', 'kennen wir uns']],
        ['mensch', ['mensch', 'roboter', 'ki', 'computer', 'maschine', 'bot', 'echt', 'lebst du', 'programm']],
        ['geheimnis', ['geheim*', 'loesung', 'raetsel*', 'verrat*', 'tipp', 'code', 'passwort']],
        ['hilfe', ['hilfe', 'hilf*', 'helfen', 'rat', 'was soll ich', 'was muss ich', 'was tun']],
        ['befinden', ['wie geht', 'gehts', 'geht es dir', 'alles gut', 'wie fuehlst']],
        ['ort', ['wo bist', 'woher', 'wohnst', 'ort', 'adresse', 'von wo']],
        ['zukunft', ['zukunft', 'morgen', 'spaeter', 'naechste*', 'wird passieren']],
        ['vergangenheit', ['vergangenheit', 'gestern', 'frueher', 'damals', 'geschichte']],
        ['zeit', ['zeit*', 'uhr', 'uhrzeit', 'jahr', 'datum', 'wie spaet']],
        ['agentur', ['agentur', 'flux', 'dueck', 'zentrale', 'chef', 'firma']],
        ['agenten', ['agent', 'agenten', 'mission*', 'einsatz', 'team']],
        ['artefakt', ['artefakt*', 'archiv', 'sammlung', 'fundstueck*']],
        ['unfreundlich', ['bloed*', 'doof', 'dumm*', 'idiot*', 'nervig', 'hau ab', 'halt die', 'scheiss*']],
        ['danke', ['danke*', 'dankeschoen']],
        ['abschied', ['tschuess', 'ciao', 'bis dann', 'bis bald', 'bis morgen', 'gute nacht', 'machs gut']],
        ['gruss', ['hallo', 'hi', 'hey', 'moin', 'servus', 'guten tag', 'guten morgen', 'guten abend', 'huhu']],
        ['lachen', ['haha*', 'hehe*', 'lol', 'witzig', 'lustig']],
        ['ja', ['^ja', '^jo', '^jup', '^klar', '^genau', '^ok', '^okay']],
        ['nein', ['^nein', '^nee', '^noe', '^niemals', '^doch']]
    ];
    const KRISE = /(umbringen|suizid|selbstmord|nicht mehr leben|sterben will|will sterben|mir das leben nehmen|mich verletzen|ritze mich)/;
    const KRISE_ANTWORT = 'Kurz ohne Rätsel, denn das ist wichtig: Ich bin nur eine Figur im Spiel und kann dir nicht richtig helfen. Bitte sprich mit jemandem. Die TelefonSeelsorge ist kostenlos und rund um die Uhr da: 0800 111 0 111 oder 0800 111 0 222. Bei akuter Gefahr: 112.';
    const STOPP = new Set(('aber alle allem allen aller alles also andere auch beim bitte bist dann darf dass dein deine deinem deinen denn dich diese diesem diesen dieser dieses doch dort drei durch eigentlich eine einem einen einer eines einfach etwas euch euer ganz geht gerade gern gibt habe haben hast hatte heute hier ich ihr immer irgendwas jetzt kann kannst keine keinen leider machen macht manchmal mehr mein meine meinem meinen mich muss musst nach nicht nichts noch oder ohne schon sein seine sich sind soll sollte sonst ueber und uns unter viel vielleicht vom von wann war waren warum was weil weiss weisst welche welcher wenn werde werden wie wieder wieso will willst wird wirklich wirst woher wohin wurde zum zur zwischen').split(' '));

    const slug = () => (window.agentName && window.agentSlug) ? window.agentSlug(window.agentName) : '';
    const norm = t => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim();

    function lade() {
        const s = slug();
        if (!s) return null;
        try {
            const d = JSON.parse(localStorage.getItem('flux_kontakt_' + s));
            if (d && Array.isArray(d.verlauf)) return d;
        } catch (e) { /* unlesbar: neu beginnen */ }
        const neu = { start: Date.now() + zufall(1, 3) * TAG, verlauf: [], offen: null, gelesen: 0, beutel: {}, gemerkt: [], naechster: 0, anzahl: 0 };
        speichere(neu);
        return neu;
    }
    function speichere(d) {
        try { localStorage.setItem('flux_kontakt_' + slug(), JSON.stringify(d)); } catch (e) { /* Speicher voll */ }
    }

    // Nichts wiederholt sich, bevor alles aus einer Gruppe einmal dran war.
    function ziehe(d, gruppe) {
        let rest = (d.beutel[gruppe] || []).filter(i => i < T[gruppe].length);
        if (!rest.length) rest = T[gruppe].map((_, i) => i).sort(() => Math.random() - 0.5);
        const zuletzt = d.verlauf.slice(-80).filter(m => m.von === 'er').map(m => m.text);
        const frisch = rest.filter(i => !zuletzt.some(x => x === T[gruppe][i]));
        const i = frisch.length ? frisch[frisch.length - 1] : rest[rest.length - 1];
        d.beutel[gruppe] = rest.filter(x => x !== i);
        return T[gruppe][i];
    }

    function passt(muster, text, woerter) {
        if (muster[0] === '^') return woerter[0] === muster.slice(1) && woerter.length <= 4;
        if (muster.endsWith('*')) return woerter.some(w => w.startsWith(muster.slice(0, -1)));
        return (' ' + text + ' ').includes(' ' + muster + ' ');
    }

    // Auffälligstes Wort: im Deutschen sind das meist großgeschriebene Hauptwörter.
    function merkwort(roh) {
        const teile = (roh.match(/[A-Za-zÄÖÜäöüß]+/g) || []).filter(w => w.length >= 4 && w.length <= 24 && !STOPP.has(norm(w)));
        const gross = teile.filter((w, i) => i > 0 && /^[A-ZÄÖÜ]/.test(w));
        const liste = gross.length ? gross : teile.filter(w => w.length >= 6);
        if (!liste.length) return '';
        const w = liste.sort((a, b) => b.length - a.length)[0];
        return gross.length ? w : '„' + w + '“';
    }

    function altesWort(d) {
        const alt = d.gemerkt.filter(g => Date.now() - g.ts > TAG / 2);
        if (!alt.length) return '';
        const g = alt[Math.floor(Math.random() * alt.length)];
        d.gemerkt = d.gemerkt.filter(x => x !== g);
        return g.wort;
    }

    function antwortAuf(d, roh) {
        const text = norm(roh), woerter = text.split(' ');
        if (KRISE.test(text)) return { text: KRISE_ANTWORT, krise: true };

        const wort = merkwort(roh);
        if (wort && !d.gemerkt.some(g => g.wort === wort)) d.gemerkt = d.gemerkt.concat({ wort, ts: Date.now() }).slice(-12);

        for (const [thema, muster] of THEMEN) {
            if (muster.some(m => passt(m, text, woerter))) return { text: ziehe(d, thema) };
        }
        if (d.anzahl > 5 && Math.random() < 0.1) {
            const w = altesWort(d);
            if (w) return { text: ziehe(d, 'erinnerung').replace('{w}', w) };
        }

        const frage = [['wer', /\b(wer|wen|wem)\b/], ['wo', /\b(wo|wohin)\b/], ['wann', /\bwann\b/], ['warum', /\b(warum|wieso|weshalb)\b/], ['was', /\bwas\b/], ['wie', /\bwie\b/]]
            .find(([, r]) => r.test(text));
        if (frage) return { text: ziehe(d, 'frage_' + frage[0]) };
        if (/\?\s*$/.test(roh) || /^(bist|kannst|hast|ist|gibt|darf|soll|willst|weisst|kommst|muss|kann|hat|magst|sind|war|wird|wirst)\b/.test(text)) {
            return { text: ziehe(d, 'frage_janein') };
        }
        // Die Nachtsätze nur, wenn nichts Passenderes da ist.
        if (new Date().getHours() < 5 && Math.random() < 0.4) return { text: ziehe(d, 'nacht') };
        if (gruselErlaubt(d) && Math.random() < 0.25) return { text: ziehe(d, 'unheimlich') };
        const geradeGehabt = d.verlauf.filter(m => m.von === 'er').slice(-15).some(m => m.text === '...');
        if (!geradeGehabt && Math.random() < 0.08) return { text: '...' }; // er weiß nicht recht, was er sagen soll
        if (wort && Math.random() < 0.75) return { text: ziehe(d, 'wort').replace('{w}', wort) };
        return { text: ziehe(d, 'sonst') };
    }

    function wartezeit(d) {
        // Zum Testen: beim Admin-Konto antwortet er immer sofort und bleibt nie stumm.
        if (window.istAdminNz || window.adminMerkerAktiv) return 800;
        if (d.anzahl <= 3) return zufall(4, 12) * 1000;
        const r = Math.random();
        if (r < 0.07) return null; // manchmal bleibt er stumm
        if (r < 0.72) return zufall(5, 40) * 1000;
        if (r < 0.92) return zufall(2, 15) * 60000;
        return zufall(1, 4) * 3600000;
    }

    const offenSichtbar = () => !!document.getElementById('kontakt-fenster') && !document.hidden;

    function kommtAn(d, text) {
        d.verlauf = d.verlauf.concat({ von: 'er', text, ts: Date.now() }).slice(-200);
        if (offenSichtbar()) d.gelesen = Date.now();
        else if (typeof window.logEreignis === 'function') window.logEreignis('Unbekannter Kontakt: Nachricht im Komm-Link.');
    }
    // Beim Admin-Konto gibt es die Ruhezeit nicht (zum Testen).
    const gruselErlaubt = d => window.istAdminNz || window.adminMerkerAktiv || !d.ruhig || Date.now() - d.ruhig > 3 * TAG;
    function zustellen(d) {
        const offen = d.offen;
        d.offen = null;
        kommtAn(d, offen.text);
        // Manchmal folgt kurz darauf noch etwas.
        if (!offen.krise && gruselErlaubt(d) && Math.random() < 0.12) d.nach = { text: ziehe(d, 'unheimlich'), faellig: Date.now() + zufall(5, 25) * 1000 };
    }
    const naechsterTermin = () => Date.now() + zufall(2, 5) * TAG;
    function vonSichAus(d) {
        if (gruselErlaubt(d) && Math.random() < 0.35) return ziehe(d, 'unheimlich');
        const w = Math.random() < 0.4 ? altesWort(d) : '';
        return w ? ziehe(d, 'erinnerung').replace('{w}', w) : ziehe(d, 'spontan');
    }

    const istUngelesen = d => d.verlauf.some(m => m.von === 'er' && m.ts > d.gelesen);

    function takt() {
        const d = lade();
        if (!d) return;
        const jetzt = Date.now();
        let geaendert = false;
        // Die eine Nachricht nach dem Blockieren oder Freigeben; sonst kommt von einem Blockierten nichts.
        if (d.letzte && jetzt >= d.letzte.faellig) { kommtAn(d, d.letzte.text); d.letzte = null; geaendert = true; }
        if (!d.blockiert) {
            if (!d.verlauf.length && jetzt >= d.start) { kommtAn(d, T.erste[0]); d.naechster = naechsterTermin(); geaendert = true; }
            if (d.nach && jetzt >= d.nach.faellig) { kommtAn(d, d.nach.text); d.nach = null; geaendert = true; }
            if (d.offen && jetzt >= d.offen.faellig) { zustellen(d); geaendert = true; }
            if (d.verlauf.length && d.naechster && jetzt >= d.naechster) { kommtAn(d, vonSichAus(d)); d.naechster = naechsterTermin(); geaendert = true; }
        }
        if (offenSichtbar() && istUngelesen(d)) { d.gelesen = jetzt; geaendert = true; }
        if (geaendert) speichere(d);
        zeige(d);
    }

    function zeige(d) {
        if (typeof window.aktualisiereKommPuls === 'function') window.aktualisiereKommPuls();
        if (typeof window.aktualisiereNetzPuls === 'function') window.aktualisiereNetzPuls();
        zeichneEintrag(d);
        zeichneVerlauf(d);
    }

    function zeichneEintrag(d) {
        const box = document.getElementById('kontakt-eintrag');
        if (!box || !(d = d || lade())) return;
        const neu = istUngelesen(d);
        const stand = d.verlauf.length ? (neu ? 'neu' : 'alt') + (d.blockiert ? '-zu' : '') : '';
        if (box.dataset.stand === stand) return;
        box.dataset.stand = stand;
        box.textContent = '';
        if (!stand) return;
        const zeile = document.createElement('div');
        zeile.textContent = '> ' + KENNUNG + (neu ? ' [NEUE NACHRICHT]' : d.blockiert ? ' [BLOCKIERT]' : '');
        zeile.style.cssText = 'cursor:pointer; padding:10px 0; margin-bottom:8px; border-bottom:1px solid rgba(190,170,255,0.25); color:' + (neu ? '#ffcc00' : '#c9b8ff') + '; text-shadow:0 0 8px currentColor;';
        zeile.addEventListener('click', oeffne);
        box.appendChild(zeile);
    }

    function zeichneVerlauf(d) {
        const fenster = document.getElementById('kontakt-fenster');
        if (!fenster) return;
        const letzte = d.verlauf.length ? d.verlauf[d.verlauf.length - 1].ts : 0;
        const stand = d.verlauf.length + ':' + letzte;
        if (fenster.dataset.stand !== stand) {
            fenster.dataset.stand = stand;
            fenster.textContent = '';
            d.verlauf.forEach(m => {
                const zeile = document.createElement('div');
                const ich = m.von === 'ich';
                zeile.style.cssText = ich ? 'color:#aaa; align-self:flex-end; text-align:right; max-width:85%;' : 'color:#c9b8ff; align-self:flex-start; text-align:left; max-width:85%;';
                const wer = document.createElement('b');
                wer.textContent = (ich ? 'Du' : 'Unbekannt') + ': ';
                const text = document.createElement('span');
                text.textContent = m.text;
                zeile.append(wer, text);
                fenster.appendChild(zeile);
            });
            fenster.scrollTop = fenster.scrollHeight;
        }
        const signal = document.getElementById('kontakt-signal');
        if (signal) signal.style.visibility = (d.letzte || (d.offen && d.offen.faellig - Date.now() < 8000)) ? 'visible' : 'hidden';
        const zeile = document.getElementById('kontakt-zeile'), knopf = document.getElementById('kontakt-sperre'), hinweis = document.getElementById('kontakt-gesperrt');
        if (!zeile || !hinweis) return;
        zeile.style.display = d.blockiert ? 'none' : 'flex';
        hinweis.style.display = d.blockiert ? 'block' : 'none';
        if (!knopf) return;
        knopf.textContent = d.blockiert ? '✓ FREIGEBEN' : '⛔ BLOCKIEREN';
        knopf.style.color = knopf.style.borderColor = d.blockiert ? '#0f8' : '#f66';
        knopf.disabled = !!d.letzte; // erst seine Nachricht abwarten
        knopf.style.opacity = d.letzte ? '0.4' : '0.85';
    }

    function sperreGetippt() {
        const d = lade();
        if (!d || d.letzte) return;
        if (d.blockiert) return sperreUmschalten(); // freigeben ohne Rückfrage, wie bei Spielern
        window.zeigeBestaetigung('Unbekannt blockieren?\n\nDiese Kennung kann dir dann keine Nachrichten mehr schicken.', sperreUmschalten);
    }

    function sperreUmschalten() {
        const d = lade();
        if (!d || d.letzte) return;
        const ruhig = !gruselErlaubt(d); // nach einem ernsten Satz nichts Unheimliches
        if (!d.blockiert) {
            // Eine wartende Antwort auf einen ernsten Satz darf nicht verloren gehen.
            if (d.offen && d.offen.krise) kommtAn(d, d.offen.text);
            d.blockiert = true;
            d.offen = null;
            d.nach = null;
            d.sperren = (d.sperren || 0) + 1;
            d.letzte = { text: ruhig ? S.zuLeise : S.zu[(d.sperren - 1) % S.zu.length], faellig: Date.now() + 4000 };
        } else {
            d.blockiert = false;
            d.naechster = naechsterTermin();
            d.letzte = { text: ruhig ? S.aufLeise : S.auf[((d.sperren || 1) - 1) % S.auf.length], faellig: Date.now() + 4000 };
        }
        speichere(d);
        zeige(d);
        setTimeout(takt, 4050);
    }

    function senden() {
        const feld = document.getElementById('kontakt-eingabe');
        const roh = feld ? feld.value.trim().slice(0, 300) : '';
        const d = lade();
        if (!roh || !d || d.blockiert) return;
        feld.value = '';
        const jetzt = Date.now();
        d.verlauf = d.verlauf.concat({ von: 'ich', text: roh, ts: jetzt }).slice(-200);
        d.anzahl++;
        d.gelesen = jetzt;
        const antwort = antwortAuf(d, roh);
        if (antwort.krise) { d.ruhig = jetzt; d.nach = null; }
        const warte = antwort.krise ? 1500 : wartezeit(d);
        if (warte !== null && !(d.offen && d.offen.krise && !antwort.krise)) {
            // Läuft schon eine Antwort, kommt nur eine: die passende zur letzten Nachricht.
            const faellig = d.offen ? Math.min(d.offen.faellig, jetzt + warte) : jetzt + warte;
            d.offen = { text: antwort.text, faellig, krise: !!antwort.krise };
        }
        speichere(d);
        zeige(d);
        if (d.offen) setTimeout(takt, Math.max(0, d.offen.faellig - Date.now()) + 50);
    }

    function oeffne() {
        const inhalt = document.getElementById('netzwerk-content');
        const d = lade();
        if (!inhalt || !d) return;
        inhalt.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
                <h3 style="color:#c9b8ff; margin:0; min-width:0; overflow-wrap:anywhere; text-align:left; text-shadow:0 0 10px #8a6cff;">[ ${KENNUNG} ]</h3>
                <div id="kontakt-moderation" style="flex:none;"></div>
            </div>
            <div id="kontakt-fenster" style="height:280px; border:1px solid #8a6cff; background:rgba(8,4,20,0.85); padding:10px; overflow-y:auto; display:flex; flex-direction:column; gap:8px; font-size:0.85em; overflow-wrap:anywhere;"></div>
            <div id="kontakt-signal" style="visibility:hidden; color:#8a6cff; font-size:0.7em; padding:5px 0; text-align:left;">▒▒ Signal wird empfangen …</div>
            <div id="kontakt-gesperrt" style="display:none; border:1px solid #f66; color:#f99; padding:8px; font-size:0.75em;">Du hast diese Kennung blockiert. Ihr könnt euch nichts schicken, solange die Blockierung besteht.</div>
            <div id="kontakt-zeile" style="display:flex; gap:5px;">
                <div class="schreibfeld" id="kontakt-eingabe" contenteditable="plaintext-only" role="textbox" aria-label="Nachricht..." enterkeyhint="send" autocapitalize="sentences" data-platzhalter="Nachricht..." style="flex-grow:1; min-width:0; background:#000; border:1px solid #8a6cff; color:#c9b8ff; padding:8px; font-family:monospace; outline:none;"></div>
                <button class="modell-btn" id="kontakt-senden" style="margin:0; width:auto; padding:0 15px; border-color:#8a6cff; color:#c9b8ff;">SENDEN</button>
            </div>
            <button class="modell-btn" style="margin-top:15px; border-style:dashed; width:100%;" onclick="window.closeKontaktChat()">FUNK TRENNEN</button>`;
        if (window.baueEckKnopf) {
            const knopf = window.baueEckKnopf('⛔ BLOCKIEREN', '#f66', sperreGetippt);
            knopf.id = 'kontakt-sperre';
            document.getElementById('kontakt-moderation').appendChild(knopf);
        }
        document.getElementById('kontakt-senden').addEventListener('click', senden);
        document.getElementById('kontakt-eingabe').addEventListener('keydown', e => { if (e.key === 'Enter') senden(); });
        window.currentChatTarget = null;
        if (window._backStack) {
            window._backStack.push('closeKontaktChat');
            history.pushState({ zurueckTiefe: window._backStack.length }, '', location.href);
        }
        d.gelesen = Date.now();
        speichere(d);
        zeige(d);
    }

    window.closeKontaktChat = function () {
        const stapel = window._backStack;
        if (stapel && stapel[stapel.length - 1] === 'closeKontaktChat') {
            stapel.pop();
            if (typeof window._unterdrueckeNaechstesPopstate === 'function') window._unterdrueckeNaechstesPopstate();
            history.back();
        }
        if (typeof window.switchNetzwerkTab === 'function') window.switchNetzwerkTab('chat');
    };

    window.kontakt = {
        ungelesen() { const d = lade(); return !!d && istUngelesen(d); },
        zeichneEintrag() { zeichneEintrag(); },
        // Admin-Befehl: Er schreibt sofort (erste Nachricht, wartende Antwort oder eine neue).
        ausloesen() {
            const d = lade();
            if (!d || d.blockiert) return '';
            let was;
            if (!d.verlauf.length) { kommtAn(d, T.erste[0]); d.naechster = naechsterTermin(); was = 'erste'; }
            else if (d.offen) { zustellen(d); was = 'antwort'; }
            else { kommtAn(d, vonSichAus(d)); was = 'neu'; }
            speichere(d);
            zeige(d);
            return was;
        }
    };

    setInterval(takt, 2000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) takt(); });
})();
