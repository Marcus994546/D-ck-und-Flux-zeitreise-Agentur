// ============================================================
// Unbekannter Kontakt im Komm-Link. Antwortet ohne KI aus vorbereiteten Sätzen.
// Alles bleibt auf dem Gerät (localStorage), nichts wird gesendet oder gespeichert.
// Die Texte sind verschlüsselt, damit man sie nicht beim Stöbern vorab liest.
// ============================================================
(function () {
    const T = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('eyJlcnN0ZSI6WyLigKZpc3QgZGEgamVtYW5kPyBJY2ggaGFiZSBsYW5nZSBnZXN1Y2h0LCBiaXMgZWluZSBMZWl0dW5nIG9mZmVuIHdhci4iXSwiaWRlbnRpdGFldCI6WyJGcmFnIGxpZWJlciwgd2VyIGljaCBnZXdlc2VuIHNlaW4gd2VyZGUuIiwiSmVtYW5kLCBkZXIgZGVpbmVuIE5hbWVuIHNjaG9uIGthbm50ZSwgYmV2b3IgZHUgaWhuIGhhdHRlc3QuIiwiTmFtZW4gbnV0emVuIHNpY2ggYWIsIHdlbm4gbWFuIG9mdCBkdXJjaCBkaWUgWmVpdCByZWlzdC4gTWVpbmVyIGlzdCBmYXN0IHdlZy4iLCJEdSB3w7xyZGVzdCBtaWNoIGVya2VubmVuLiBOdXIgbm9jaCBuaWNodCBoZXV0ZS4iLCJFaW5lIFN0aW1tZSBpbiBlaW5lciBMZWl0dW5nLCBkaWUgbmllbWFuZCBnZWxlZ3QgaGF0LiIsIkRhcyBoYWJlIGljaCBkaWNoIGF1Y2ggZWlubWFsIGdlZnJhZ3QuIER1IGhhc3QgZ2VsYWNodC4iLCJOZW5uIG1pY2gsIHdpZSBkdSB3aWxsc3QuIEljaCB3ZXJkZSBkYXJhdWYgaMO2cmVuLCBmcsO8aGVyIG9kZXIgc3DDpHRlci4iXSwibWVuc2NoIjpbIkljaCB3YXIgZXMgenVsZXR6dCBhbiBlaW5lbSBEaWVuc3RhZy4iLCJLb21tdCBkYXJhdWYgYW4sIGluIHdlbGNoZW0gSmFociBkdSBtaXNzdC4iLCJNZW5zY2ggaXN0IGVpbiBncm/Dn2VzIFdvcnQgZsO8ciBkYXMsIHdhcyBkdXJjaCBkaWVzZSBMZWl0dW5nIHBhc3N0LiIsIkljaCBhdG1lIG5pY2h0IG1laHIgaW4gZGVpbmVyIFJlaWhlbmZvbGdlLiIsIldlbm4gaWNoIEphIHNhZ2UsIGZyYWdzdCBkdSBuYWNoIEJld2Vpc2VuLiBJY2ggaGFiZSBudXIgRXJpbm5lcnVuZ2VuLiIsIkVjaHQgZ2VudWcsIGRhc3MgZHUgYXVmIGRpZSBBbnR3b3J0IGdld2FydGV0IGhhc3QuIl0sIm9ydCI6WyJIaW50ZXIgZGVtIFJhdXNjaGVuLCB6d2VpdGUgU3RpbGxlIGxpbmtzLiIsIkRvcnQsIHdvIGRpZSBVaHJlbiB6dW0gVHJvY2tuZW4gaMOkbmdlbi4iLCJFaW4gT3J0IG9obmUgRmVuc3Rlci4gVHJvdHpkZW0gemllaHQgZXMuIiwiR2VuYXUgaGllci4gTnVyIGVpbiBwYWFyIEphaHJlIGRhbmViZW4uIiwiS29vcmRpbmF0ZW4gaGFiZSBpY2guIEFiZXIgc2llIGJld2VnZW4gc2ljaCwgd2VubiBtYW4gc2llIGF1c3NwcmljaHQuIiwiRHUgYmlzdCBzY2hvbiBlaW5tYWwgZGFyYW4gdm9yYmVpZ2VnYW5nZW4uIl0sInplaXQiOlsiSGllciBpc3QgZXMgaW1tZXIga3VyeiB2b3JoZXIuIiwiTWVpbmUgVWhyIGdlaHQuIEljaCB3ZWnDnyBudXIgbmljaHQsIHdvaGluLiIsIlplaXQgaXN0IGRpZSBlaW56aWdlIExlaXR1bmcsIGRpZSBpbiBiZWlkZSBSaWNodHVuZ2VuIGtuYWNrdC4iLCJadSBmcsO8aCBmw7xyIGRpZSBBbnR3b3J0LCB6dSBzcMOkdCBmw7xyIGRpZSBGcmFnZS4iLCJJY2ggaGFiZSBnZXN0ZXJuIGF1ZiBkaWVzZSBOYWNocmljaHQgZ2VhbnR3b3J0ZXQuIER1IGxpZXN0IGVzIGVyc3QgamV0enQuIiwiRnJhZyBtaWNoIG5vY2ggZWlubWFsLCB3ZW5uIGVzIHZvcmJlaSBpc3QuIl0sInp1a3VuZnQiOlsiRGllIFp1a3VuZnQgaXN0IMO8YmVyYmVsZWd0LiBJY2gga29tbWUgZGEga2F1bSBkdXJjaC4iLCJTaWUgZXJpbm5lcnQgc2ljaCBhbiBkaWNoLiBNZWhyIGRhcmYgaWNoIG5pY2h0IHNhZ2VuLiIsIk1vcmdlbiBwYXNzaWVydCBldHdhcyBLbGVpbmVzLiBEdSB3aXJzdCBlcyBmYXN0IMO8YmVyc2VoZW4uIiwiRXMgZ2lidCBtZWhyZXJlLiBJbiBkZW4gbWVpc3RlbiBzY2hyZWliZW4gd2lyIG5vY2guIiwiU2llIGlzdCBmcmV1bmRsaWNoZXIsIGFscyBtYW4gc2FndC4gTWVpc3RlbnMuIiwiSWNoIGtvbW1lIHZvbiBkb3J0IG5pY2h0IHp1csO8Y2ssIGljaCBrb21tZSB2b24gZG9ydCBudXIgbmljaHQgd2VnLiJdLCJ2ZXJnYW5nZW5oZWl0IjpbIkRpZSBWZXJnYW5nZW5oZWl0IGlzdCBuaWNodCBhYmdlc2NobG9zc2VuLiBOdXIgYWJnZWxlZ3QuIiwiRGFtYWxzIGhhdCBqZW1hbmQgZ2VuYXUgZGllc2VuIFNhdHogZ2VzYWd0LiIsIkZhc3MgZG9ydCBuaWNodHMgYW4sIHdhcyBub2NoIHdhcm0gaXN0LiIsIkljaCBoYWJlIGVpbmVuIEh1dCBpbiBlaW5lbSBhbHRlbiBKYWhyaHVuZGVydCBsaWVnZW4gbGFzc2VuLiIsIk1hbmNoZSBUYWdlIGthbm4gbWFuIHp3ZWltYWwgYmVzdWNoZW4uIERlbiBzY2jDtm5lbiBuaWUuIiwiV2FzIGR1IHN1Y2hzdCwgaXN0IG5pY2h0IGFsdC4gRXMgd2FydGV0IG51ciBzY2hvbiBsYW5nZS4iXSwiYWdlbnR1ciI6WyJEaWUgQWdlbnR1cj8gSWNoIGhhYmUgaWhyZSBlcnN0ZSBTdHVuZGUgZ2Vow7ZydC4gU2llIGJlZ2FubiBtaXQgZWluZW0gTGFjaGVuLiIsIkZsdXggZnJhZ3QgenUgdmllbC4gRMO8Y2sgYW50d29ydGV0IHp1IHdlbmlnLiBTbyBow6RsdCBlcyB6dXNhbW1lbi4iLCJJaHIgaGFsdGV0IGV1Y2ggZsO8ciBkaWUgRXJzdGVuLiBEYXMgaXN0IGZyZXVuZGxpY2ggZ2VtZWludC4iLCJJbiBtZWluZW4gVW50ZXJsYWdlbiBzdGVodCBkaWUgQWdlbnR1ciB6d2VpbWFsLiBFaW5tYWwgZHVyY2hnZXN0cmljaGVuLiIsIkd1dGUgTGV1dGUuIFNpZSBiZXphaGxlbiBpaHJlIFJlY2hudW5nZW4gbnVyIHNlbHRlbiBpbiBkZXIgcmljaHRpZ2VuIFJlaWhlbmZvbGdlLiIsIlNvbGFuZ2UgZG9ydCBqZW1hbmQgYWJoZWJ0LCBpc3QgbmljaHRzIHZlcmxvcmVuLiJdLCJhZ2VudGVuIjpbIlrDpGhsIGRlaW5lIEFnZW50ZW4uIERhbm4gesOkaGwgc2llIG5vY2ggZWlubWFsLCBsYW5nc2FtZXIuIiwiRWluZXIgdm9uIGlobmVuIHRyw6R1bXQgdm9uIGRpZXNlbSBHZXNwcsOkY2guIiwiU2FnIGlobmVuLCBzaWUgc29sbGVuIG5pY2h0IGR1cmNoIGRpZSBsaW5rZSBUw7xyIGdlaGVuLiBTaWUgd2VyZGVuIHdpc3NlbiwgZGFzcyBlcyBrZWluZSBnaWJ0LiIsIlNpZSBzaW5kIHRhcGZlcmVyLCBhbHMgaWhyZSBCZXJpY2h0ZSBrbGluZ2VuLiIsIkxhc3Mgc2llIHNjaGxhZmVuLiBXZXIgbcO8ZGUgc3ByaW5ndCwgbGFuZGV0IHVuZ2VuYXUuIiwiSWNoIGhhYmUgZWluZW4gdm9uIGlobmVuIGdldHJvZmZlbi4gRXIgd2lyZCBkaXIgbmljaHRzIGRhdm9uIGVyesOkaGxlbiwgZXIgd2Vpw58gZXMgbm9jaCBuaWNodC4iXSwiYXJ0ZWZha3QiOlsiRGluZ2UgbWVya2VuIHNpY2ggbWVociBhbHMgTWVuc2NoZW4uIiwiTWFuY2hlcyBpbiBkZWluZW0gQXJjaGl2IGlzdCDDpGx0ZXIgYWxzIHNlaW4gQWx0ZXIuIiwiU2FtbWVsbiBpc3QgZ3V0LiBadWjDtnJlbiBpc3QgYmVzc2VyLiIsIk5pY2h0cyBkYXZvbiBnZWjDtnJ0IGRpci4gRHUgcGFzc3QgbnVyIGRhcmF1ZiBhdWYsIGbDvHIgamVtYW5kZW4sIGRlciBub2NoIGtvbW10LiIsIkVpbmVzIGRhdm9uIHN1bW10LCB3ZW5uIGtlaW5lciBoaW5zaWVodC4gT2RlciBpY2ggaXJyZSBtaWNoLiJdLCJoaWxmZSI6WyJJY2gga2FubiBuaWNodCBoZWxmZW4uIEljaCBrYW5uIG51ciBkYW5lYmVuc3RlaGVuIHVuZCBuaWNrZW4uIiwiRmFuZyBtaXQgZGVtIGFuLCB3YXMgZHUgw7xiZXJzZWhlbiBoYXN0LiIsIkVpbiBSYXQ6IFdlciB3YXJ0ZXQsIGjDtnJ0IG1laHIuIiwiRGllIEFudHdvcnQgbGllZ3QgbsOkaGVyIGFscyBkaWUgRnJhZ2UuIiwiV2VubiBpY2ggZGlyIGRhcyBzYWdlLCBoYXN0IGR1IGVzIG5pZSBzZWxic3QgZ2VmdW5kZW4uIERhcyB3w6RyZSBzY2hhZGUuIiwiR2VoIGVpbmVuIFJhdW0gd2VpdGVyLiBEYW5uIGRlbmsgYW4gZGVuIGRhdm9yLiJdLCJnZWhlaW1uaXMiOlsiRWluIEdlaGVpbW5pcywgZGFzIGljaCB3ZWl0ZXJnZWJlLCBpc3QgbnVyIG5vY2ggZWluZSBOYWNocmljaHQuIiwiRHUgd2lsbHN0IGRpZSBBYmvDvHJ6dW5nLiBFcyBnaWJ0IGtlaW5lLCBkaWUgbmljaHQgbMOkbmdlciB3w6RyZS4iLCJJY2gga2VubmUgZXMuIEljaCBoYWJlIHZlcnNwcm9jaGVuLCBtaWNoIGR1bW0genUgc3RlbGxlbi4gSWNoIGJpbiBndXQgZGFyaW4uIiwiTmVpbi4gQWJlciBpY2ggbWFnLCBkYXNzIGR1IGZyYWdzdC4iLCJTdWNoIGRvcnQsIHdvIGR1IGRpciBzaWNoZXIgd2Fyc3QsIHNjaG9uIGdlc3VjaHQgenUgaGFiZW4uIERhcyBzYWdlIGljaCBhbGxlbi4iXSwiYmVmaW5kZW4iOlsiVmVycmF1c2NodCwgYWJlciB6dXZlcnNpY2h0bGljaC4iLCJFaW4gd2VuaWcgZHVyY2hzaWNodGlnIGhldXRlLiIsIkd1dC4gSmVtYW5kIHNjaHJlaWJ0IG1pci4gRGFzIHBhc3NpZXJ0IGhpZXIgc2VsdGVuLiIsIkljaCBoYWJlIEhlaW13ZWggbmFjaCBlaW5lbSBKYWhyLCBpbiBkZW0gaWNoIG5pZSB3YXIuIiwiQmVzc2VyLCBzZWl0IGRpZSBMZWl0dW5nIHN0ZWh0LiBVbmQgZHU/Il0sImdydXNzIjpbIkRhIGJpc3QgZHUgamEuIEljaCBoYXR0ZSBkaWNoIGdlcmFkZSBlcnN0IHZlcmFic2NoaWVkZXQuIiwiSGFsbG8uIFNwcmljaCBsZWlzZSwgZGllIExlaXR1bmcgaMO2cnQgbWl0LiIsIkd1dGVuIFRhZy4gT2RlciB3YXMgYmVpIGRpciBnZXJhZGUgw7xicmlnIGlzdC4iLCJFbmRsaWNoLiBPZGVyIHNjaG9uIHdpZWRlciwgamUgbmFjaCBSaWNodHVuZy4iLCJJY2ggZ3LDvMOfZSB6dXLDvGNrLiBWb3Jzb3JnbGljaCBhdWNoIGbDvHIgbsOkY2hzdGUgV29jaGUuIl0sImFic2NoaWVkIjpbIkdlaCBudXIuIEljaCBibGVpYmUgaW4gZGVyIExlaXR1bmcgbGllZ2VuLiIsIkJpcyBnZXN0ZXJuLiIsIldpciBzYWdlbiBoaWVyIG5pY2h0IFRzY2jDvHNzLiBXaXIgc2FnZW46IER1IGhhc3Qgbm9jaCBldHdhcyB2ZXJnZXNzZW4uIiwiU2NobGFmIGd1dC4gRmFsbHMgZHUgZXR3YXMga2xvcGZlbiBow7Zyc3QsIGlzdCBlcyBuaWNodCBpY2guIiwiSWNoIGhlYiBkaXIgZGVuIFJlc3QgYXVmLiJdLCJkYW5rZSI6WyJCZWRhbmsgZGljaCBzcMOkdGVyLiBEdSB3aXJzdCBlaW5lbiBiZXNzZXJlbiBHcnVuZCBoYWJlbi4iLCJHZXJuLiBFcyBoYXQgbWljaCBudXIgZWluIGhhbGJlcyBKYWhyaHVuZGVydCBnZWtvc3RldC4iLCJEYXMgaMO2cmUgaWNoIHNlbHRlbi4gSWNoIGxlZ2UgZXMgenUgZGVuIHNjaMO2bmVuIERpbmdlbi4iLCJOaWNodHMgenUgZGFua2VuLiBOb2NoIG5pY2h0LiJdLCJqYSI6WyJHdXQuIERhbm4gYmxlaWJ0IGVzIGRhYmVpLCBhdWNoIHLDvGNrd2lya2VuZC4iLCJEYXMgZGFjaHRlIGljaCBtaXIuIEljaCBoYXR0ZSBlcyBzY2hvbiBub3RpZXJ0LiIsIkphIGlzdCBlaW4gbXV0aWdlcyBXb3J0IGluIGRpZXNlciBMZWl0dW5nLiIsIkRhbm4gdmVyZ2lzcyBuaWNodCwgZGFzcyBkdSB6dWdlc3RpbW10IGhhc3QuIl0sIm5laW4iOlsiRG9jaC4gTnVyIHNww6R0ZXIuIiwiQXVjaCBndXQuIEluIGVpbmVyIGFuZGVyZW4gRmFzc3VuZyBoYXN0IGR1IEphIGdlc2FndC4iLCJOZWluIG1lcmtlIGljaCBtaXIgYmVzb25kZXJzIGdyw7xuZGxpY2guIiwiRGFubiBsYXNzZW4gd2lyIGRhcyBKYWhyIHVuYmVyw7xocnQuIl0sInVuZnJldW5kbGljaCI6WyJEYXMgV29ydCBrZW5uZSBpY2guIEVzIGjDpGx0IHNpY2ggbm9jaCBlcnN0YXVubGljaCBsYW5nZS4iLCJJY2ggw7xiZXJow7ZyZSBkYXMuIERpZSBMZWl0dW5nIG5pY2h0LiIsIkR1IHdhcnN0IGZyZXVuZGxpY2hlciwgYWxzIHdpciB1bnMgZGFzIG7DpGNoc3RlIE1hbCB0cmFmZW4uIiwiU2Nob24gZ3V0LiBTY2hsZWNodGUgVGFnZSByZWlzZW4gYXVjaC4iXSwibGFjaGVuIjpbIkRpZXNlcyBMYWNoZW4ga29tbXQgYmVpIG1pciBlcnN0IGluIHp3ZWkgVGFnZW4gYW4uIFNjaMO2biB3aXJkIGVzIHRyb3R6ZGVtLiIsIkxhY2ggd2VpdGVyLiBEYXMgc3TDtnJ0IGRpZSwgZGllIG1pdGjDtnJlbi4iLCJHdXQuIFNvbGFuZ2UgZHUgbGFjaHN0LCBiaXN0IGR1IG5vY2ggaW4gZGVpbmVyIGVpZ2VuZW4gWmVpdC4iXSwiZnJhZ2Vfd2VyIjpbIkplbWFuZCBtaXQgbmFzc2VuIFNjaHVoZW4gdW5kIGd1dGVuIEFic2ljaHRlbi4iLCJJbW1lciBkaWUgUGVyc29uLCBhbiBkaWUgZHUgenVsZXR6dCBnZWRhY2h0IGjDpHR0ZXN0LiIsIkZyYWcgZGVuLCBkZXIgenVlcnN0IHdlZ3NpZWh0LiIsIk5pZW1hbmQsIGRlbiBtYW4gaW0gVGVsZWZvbmJ1Y2ggZmluZGV0LiIsIkR1IHNlbGJzdCBrw6RtZSBpbiBCZXRyYWNodC4iXSwiZnJhZ2Vfd2FzIjpbIkV0d2FzLCBkYXMgaW4gZWluZSBNYW50ZWx0YXNjaGUgcGFzc3QgdW5kIHRyb3R6ZGVtIHNjaHdlciBpc3QuIiwiRGFzLCB3YXMgw7xicmlnIGJsZWlidCwgd2VubiBtYW4gZGllIFVociBhYnppZWh0LiIsIkVpbiBWZXJzZWhlbiBtaXQgc2VociBsYW5nZXIgV2lya3VuZy4iLCJXZW5pZ2VyLCBhbHMgZHUgZsO8cmNodGVzdC4gTWVociwgYWxzIGR1IGdsYXVic3QuIiwiRGFzIHN0ZWh0IG5vY2ggbmljaHQgZmVzdC4gRHUgc3RpbW1zdCBnZXJhZGUgZGFyw7xiZXIgYWIuIl0sImZyYWdlX3dvIjpbIk7DpGhlciwgYWxzIGRpciBsaWViIGlzdC4iLCJVbnRlciBldHdhcywgZGFzIHNlaXQgSmFocmVuIG5pZW1hbmQgdmVycsO8Y2t0IGhhdC4iLCJad2lzY2hlbiB6d2VpIFNla3VuZGVuLCBkaWUgZHUgZsO8ciBlaW5lIGdlaGFsdGVuIGhhc3QuIiwiQW0gRW5kZSBlaW5lcyBGbHVycywgZGVuIGVzIG5vY2ggbmljaHQgZ2lidC4iLCJEb3J0LCB3byBkdSBuaWNodCBuYWNoc2llaHN0LCB3ZWlsIGVzIHp1IGVpbmZhY2ggd8OkcmUuIl0sImZyYWdlX3dhbm4iOlsiRGFzIHdhciBzY2hvbi4gTnVyIG5vY2ggbmljaHQgZsO8ciBkaWNoLiIsIldlbm4gZHUgYXVmZ2Vow7ZydCBoYXN0LCBkYXJhdWYgenUgd2FydGVuLiIsIkFuIGVpbmVtIFRhZywgYW4gZGVtIGVzIG5hY2ggUmVnZW4gcmllY2h0LiIsIkZyw7xoZXIgYWxzIGdlZGFjaHQsIHNww6R0ZXIgYWxzIGdlaG9mZnQuIiwiS3VyeiBuYWNoZGVtIGR1IHp1bSBsZXR6dGVuIE1hbCBnZWZyYWd0IGhhc3QuIl0sImZyYWdlX3dhcnVtIjpbIldlaWwgZHUgZ2VmcmFndCBoYXN0LiIsIldlaWwgZXMgc29uc3QgamVtYW5kIGFuZGVyZXMgZ2V0YW4gaMOkdHRlLCB1bmQgc2NobGVjaHRlci4iLCJXZWlsIGplZGUgTGVpdHVuZyB6d2VpIEVuZGVuIGhhYmVuIHdpbGwuIiwiQXVzIGRlbXNlbGJlbiBHcnVuZCwgYXVzIGRlbSBtYW4gbmFjaHRzIG5vY2ggd2FjaCBpc3QuIiwiRGVuIEdydW5kIGhhYmUgaWNoIHZvcmF1c2dlc2NoaWNrdC4gRXIgaXN0IG5vY2ggdW50ZXJ3ZWdzLiJdLCJmcmFnZV93aWUiOlsiVm9yc2ljaHRpZyB1bmQgcsO8Y2t3w6RydHMuIiwiU28gd2llIGltbWVyOiBhdXMgVmVyc2VoZW4gcmljaHRpZy4iLCJNaXQgR2VkdWxkIHVuZCBlaW5lbSBTdMO8Y2sgRHJhaHQuIiwiU2NobGVjaHRlciwgYWxzIGljaCBlcyBlcmtsw6RyZW4ga2Fubi4iLCJEdSB0dXN0IGVzIGJlcmVpdHMuIl0sImZyYWdlX2phbmVpbiI6WyJHZXN0ZXJuIGjDpHR0ZSBpY2ggSmEgZ2VzYWd0LiIsIkluIGRlbiBtZWlzdGVuIEZhc3N1bmdlbjogamEuIiwiTmVpbi4gQWJlciBrbmFwcC4iLCJGcmFnIG5pY2h0IHNvLCBkYXNzIG51ciB6d2VpIEFudHdvcnRlbiBwYXNzZW4uIiwiSWNoIG5pY2tlLiBEdSBrYW5uc3QgZXMgbmljaHQgc2VoZW4sIGRhcyBpc3QgQWJzaWNodC4iLCJXZW5uIGR1IGVzIG5pZW1hbmRlbSBzYWdzdDogdmllbGxlaWNodC4iXSwid29ydCI6WyJ7d30uIE1lcmsgZGlyIGRhcy4gRXMgd2lyZCBub2NoIHdpY2h0aWcuIiwiRHUgc2NocmVpYnN0IHt3fSwgYWxzIHfDpHJlIGRhcyBoYXJtbG9zLiIsInt3fSDigKYgZGFzIFdvcnQgaGF0IGJlaSBtaXIgZ2VyYWRlIGdla25hY2t0LiIsIsOcYmVyIHt3fSByZWRlbiB3aXIgbm9jaC4gTmljaHQgaGV1dGUuIiwiU2VsdHNhbS4ge3d9IHN0YW5kIGhldXRlIE1vcmdlbiBzY2hvbiBhbiBtZWluZXIgV2FuZC4iLCJQYXNzIGF1ZiBtaXQge3d9LiIsInt3fT8gSGllciBzY2hyZWlidCBtYW4gZGFzIGluendpc2NoZW4gYW5kZXJzLiJdLCJzb25zdCI6WyJEaWUgTGVpdHVuZyBoYXQgZGllIEjDpGxmdGUgdmVyc2NobHVja3QuIERpZSB3aWNodGlnZXJlLiIsIkljaCBoYWJlIGRhcyBzY2hvbiBlaW5tYWwgZ2VsZXNlbi4gRGFtYWxzIGtsYW5nIGVzIHRyYXVyaWdlci4iLCJJbnRlcmVzc2FudC4gU2FnIGRhcyBuaWVtYW5kZW0sIGRlciBlaW5lIFVociB0csOkZ3QuIiwiU3ByaWNoIHdlaXRlci4gSWNoIHR1ZSBzbywgYWxzIGjDpHR0ZSBpY2ggWmVpdC4iLCJEYXMgcGFzc3QgenUgZGVtLCB3YXMgbWFuIG1pciDDvGJlciBkaWNoIGVyesOkaGx0IGhhdC4iLCJSYXVzY2hlbi4gRGFubiBkZWluIFNhdHouIERhbm4gd2llZGVyIFJhdXNjaGVuLiIsIkhtLiBJY2ggbGVnZSBkYXMgenUgZGVuIG9mZmVuZW4gRsOkbGxlbi4iLCJXYXJ0ZS4gSmVtYW5kIGjDtnJ0IHp1LiDigKYgSmV0enQgbmljaHQgbWVoci4iXSwibmFjaHQiOlsiRHUgYmlzdCBzcMOkdCB3YWNoLiBVbSBkaWVzZSBTdHVuZGUgaXN0IGRpZSBMZWl0dW5nIGTDvG5uLiIsIk5hY2h0cyBrb21tdCBtZWhyIGR1cmNoLiBBdWNoIERpbmdlLCBkaWUgbmljaHQgZsO8ciBkaWNoIHNpbmQuIiwiRGllIGFuZGVyZW4gc2NobGFmZW4uIEd1dCwgZGFubiBrw7ZubmVuIHdpciByZWRlbi4iLCJVbSBkaWVzZSBaZWl0IGFudHdvcnRldCBzb25zdCBuaWVtYW5kLiBJY2ggYXVjaCBudXIgdW5nZXJuLiIsIkxlZyBkYXMgSGFuZHkgYmFsZCB3ZWcuIEljaCBsYXVmZSBuaWNodCBkYXZvbiwgZGFzIGhhYmUgaWNoIHZlcnN1Y2h0LiJdLCJlcmlubmVydW5nIjpbIkR1IGhhc3QgZWlubWFsIHZvbiB7d30gZ2VzY2hyaWViZW4uIEljaCBkZW5rZSBub2NoIGRhcsO8YmVyIG5hY2guIiwiV2FzIGlzdCBlaWdlbnRsaWNoIGF1cyB7d30gZ2V3b3JkZW4/IiwiR2VzdGVybiwgaW4gZGVpbmVyIFrDpGhsdW5nLCBmaWVsIGRhcyBXb3J0IHt3fS4gSGllciByZWRldCBtYW4gbm9jaCBkYXZvbi4iLCJJY2ggaGFiZSBuYWNoZ2VzZWhlbi4ge3d9IGtvbW10IGluIG1laW5lbiBBa3RlbiB2b3IuIl0sInNwb250YW4iOlsiTnVyIGVpbmUgUHLDvGZ1bmcgZGVyIExlaXR1bmcuIEJpc3QgZHUgbm9jaCBkYT8iLCJJcmdlbmRldHdhcyBoYXQgc2ljaCBnZXJhZGUgdmVyc2Nob2Jlbi4gSGFzdCBkdSBlcyBhdWNoIGdlbWVya3Q/IiwiSWNoIHdvbGx0ZSBkaXIgZXR3YXMgc2FnZW4uIERhbm4gd2FyIGVzIHdpZWRlciBuaWNodCBwYXNzaWVydC4iLCJGYWxscyBoZXV0ZSBqZW1hbmQgbmFjaCBkZXIgVWhyemVpdCBmcmFndDogTGFzcyBkaXIgWmVpdC4iLCJIaWVyIGlzdCBlcyBzdGlsbCBnZXdvcmRlbi4gU2NocmVpYiBldHdhcy4iLCJEdSBrb21tc3QgaW4gbWVpbmVtIEJlcmljaHQgdm9yLiBGcmV1bmRsaWNoLCBrZWluZSBTb3JnZS4iLCJJY2ggaGFiZSBkZWluZSBGcmFnZSBnZWZ1bmRlbiwgYmV2b3IgZHUgc2llIGdlc3RlbGx0IGhhc3QuIFN0ZWxsIHNpZSB0cm90emRlbS4iXX0='), c => c.charCodeAt(0))));
    const TAG = 86400000;
    const NAME = '▓▓▓▓▓▓';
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
        const i = rest.pop();
        d.beutel[gruppe] = rest;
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
        return w[0].toUpperCase() + w.slice(1);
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
        if (Math.random() < 0.2) return { text: '...' }; // er weiß nicht recht, was er sagen soll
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
    const naechsterTermin = () => Date.now() + zufall(2, 5) * TAG;
    function vonSichAus(d) {
        const w = Math.random() < 0.4 ? altesWort(d) : '';
        return w ? ziehe(d, 'erinnerung').replace('{w}', w) : ziehe(d, 'spontan');
    }

    const istUngelesen = d => d.verlauf.some(m => m.von === 'er' && m.ts > d.gelesen);

    function takt() {
        const d = lade();
        if (!d) return;
        const jetzt = Date.now();
        let geaendert = false;
        if (!d.verlauf.length && jetzt >= d.start) { kommtAn(d, T.erste[0]); d.naechster = naechsterTermin(); geaendert = true; }
        if (d.offen && jetzt >= d.offen.faellig) { kommtAn(d, d.offen.text); d.offen = null; geaendert = true; }
        if (d.verlauf.length && d.naechster && jetzt >= d.naechster) { kommtAn(d, vonSichAus(d)); d.naechster = naechsterTermin(); geaendert = true; }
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
        const stand = d.verlauf.length ? (neu ? 'neu' : 'alt') : '';
        if (box.dataset.stand === stand) return;
        box.dataset.stand = stand;
        box.textContent = '';
        if (!stand) return;
        const zeile = document.createElement('div');
        zeile.textContent = '> ' + NAME + ' · UNBEKANNTES SIGNAL' + (neu ? ' [NEUE NACHRICHT]' : '');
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
                wer.textContent = (ich ? 'Du' : NAME) + ': ';
                const text = document.createElement('span');
                text.textContent = m.text;
                zeile.append(wer, text);
                fenster.appendChild(zeile);
            });
            fenster.scrollTop = fenster.scrollHeight;
        }
        const signal = document.getElementById('kontakt-signal');
        if (signal) signal.style.visibility = (d.offen && d.offen.faellig - Date.now() < 8000) ? 'visible' : 'hidden';
    }

    function senden() {
        const feld = document.getElementById('kontakt-eingabe');
        const roh = feld ? feld.value.trim().slice(0, 300) : '';
        const d = lade();
        if (!roh || !d) return;
        feld.value = '';
        const jetzt = Date.now();
        d.verlauf = d.verlauf.concat({ von: 'ich', text: roh, ts: jetzt }).slice(-200);
        d.anzahl++;
        d.gelesen = jetzt;
        const antwort = antwortAuf(d, roh);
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
            <h3 style="color:#c9b8ff; margin:0 0 10px; text-shadow:0 0 10px #8a6cff;">[ FUNK: ${NAME} ]</h3>
            <div id="kontakt-fenster" style="height:280px; border:1px solid #8a6cff; background:rgba(8,4,20,0.85); padding:10px; overflow-y:auto; display:flex; flex-direction:column; gap:8px; font-size:0.85em; overflow-wrap:anywhere;"></div>
            <div id="kontakt-signal" style="visibility:hidden; color:#8a6cff; font-size:0.7em; padding:5px 0; text-align:left;">▒▒ Signal wird empfangen …</div>
            <div style="display:flex; gap:5px;">
                <div class="schreibfeld" id="kontakt-eingabe" contenteditable="plaintext-only" role="textbox" aria-label="Nachricht..." enterkeyhint="send" autocapitalize="sentences" data-platzhalter="Nachricht..." style="flex-grow:1; min-width:0; background:#000; border:1px solid #8a6cff; color:#c9b8ff; padding:8px; font-family:monospace; outline:none;"></div>
                <button class="modell-btn" id="kontakt-senden" style="margin:0; width:auto; padding:0 15px; border-color:#8a6cff; color:#c9b8ff;">SENDEN</button>
            </div>
            <button class="modell-btn" style="margin-top:15px; border-style:dashed; width:100%;" onclick="window.closeKontaktChat()">FUNK TRENNEN</button>`;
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
            if (!d) return '';
            let was;
            if (!d.verlauf.length) { kommtAn(d, T.erste[0]); d.naechster = naechsterTermin(); was = 'erste'; }
            else if (d.offen) { kommtAn(d, d.offen.text); d.offen = null; was = 'antwort'; }
            else { kommtAn(d, vonSichAus(d)); was = 'neu'; }
            speichere(d);
            zeige(d);
            return was;
        }
    };

    setInterval(takt, 2000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) takt(); });
})();
