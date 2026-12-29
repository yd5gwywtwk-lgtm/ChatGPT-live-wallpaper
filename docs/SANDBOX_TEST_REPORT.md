# Maintenance regression checks

Run node --test for JSON media types and origin rejection, the 8 MiB limit and fallback, and Windows log rotation. Run node tests/preview-smoke.mjs for preview routes. Run node tests/wallpaper.mjs for the temporary Chrome profile.

The 25 layout checks passed. B26 blocked cross-origin media under an injected test policy. B27 decoded a multi-chunk MP4 with both decoders. B28 verified the restore shortcut and tray reminder. This sandbox does not measure the installed Desktop policy.
