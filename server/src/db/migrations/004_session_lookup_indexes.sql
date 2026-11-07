CREATE INDEX sessions_token_lookup_idx ON sessions(token_hash) WHERE NOT extras ? 'token_hash';
CREATE INDEX sessions_extra_token_lookup_idx ON sessions((extras->'token_hash')) WHERE extras ? 'token_hash';
