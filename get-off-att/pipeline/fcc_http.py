"""Authenticated GETs against the FCC Broadband Data Collection public API.

The FCC API wants the account's `username` and `hash_value` as request headers. Python's default
HTTPRedirectHandler copies every request header onto the redirected request, to any host and even
from https: to http: (docs/audits/security.md SEC-09). This opener keeps the credentials only when
the redirect stays on the same https scheme, host and port; any other redirect is still followed,
but without the credential headers.
"""
import os, urllib.parse, urllib.request

CRED_HEADERS = ("username", "hash_value")


def _origin(url):
    u = urllib.parse.urlsplit(url)
    return (u.scheme.lower(), (u.hostname or "").lower(), u.port)


class _SameOriginCredentials(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        new = super().redirect_request(req, fp, code, msg, headers, newurl)
        if new is not None:
            old, nxt = _origin(req.full_url), _origin(new.full_url)
            if nxt != old or nxt[0] != "https":
                for h in CRED_HEADERS:
                    new.remove_header(h.capitalize())  # Request stores header names as str.capitalize()
        return new


_opener = urllib.request.build_opener(_SameOriginCredentials)


def fcc_request(url):
    return urllib.request.Request(url, headers={
        "username": os.environ["FCC_USERNAME"], "hash_value": os.environ["FCC_HASH_VALUE"]})


def fcc_open(url, timeout):
    """urlopen(url) with FCC credentials that are never sent to another origin on a redirect."""
    return _opener.open(fcc_request(url), timeout=timeout)
