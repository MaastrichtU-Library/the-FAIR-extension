// Copyright 2022-2026 Maastricht University Library
// SPDX-License-Identifier: Apache-2.0

// The tests we run, grouped by FAIR letter. Ids are OSTrails FAIR Core tests:
// https://tools.ostrails.eu/champion/tests/

export type Letter = 'F' | 'A' | 'I' | 'R';

export interface TestDef {
  id: string;
  letter: Letter;
  principle: string;
  label: string;
}

export const LETTERS: { letter: Letter; name: string }[] = [
  { letter: 'F', name: 'Findable' },
  { letter: 'A', name: 'Accessible' },
  { letter: 'I', name: 'Interoperable' },
  { letter: 'R', name: 'Reusable' },
];

export const TESTS: TestDef[] = [
  { id: 'fc_metadata_identifier_persistence', letter: 'F', principle: 'F1', label: 'Identifier is persistent' },
  { id: 'fc_unique_identifier', letter: 'F', principle: 'F1', label: 'Identifier is unique' },
  { id: 'fc_structured_metadata', letter: 'F', principle: 'F2', label: 'Metadata is structured' },
  { id: 'fc_grounded_metadata', letter: 'F', principle: 'F2', label: 'Metadata uses linked data' },
  { id: 'fc_metadata_identifier_in_metadata', letter: 'F', principle: 'F3', label: 'Metadata includes its own identifier' },
  { id: 'fc_data_identifier_in_metadata', letter: 'F', principle: 'F3', label: 'Metadata includes the data identifier' },
  { id: 'fc_searchable', letter: 'F', principle: 'F4', label: 'Can be found with a search engine' },

  { id: 'fc_metadata_protocol', letter: 'A', principle: 'A1.1', label: 'Metadata uses an open protocol' },
  { id: 'fc_data_protocol', letter: 'A', principle: 'A1.1', label: 'Data uses an open protocol' },
  { id: 'fc_metadata_authorization', letter: 'A', principle: 'A1.2', label: 'Metadata access can be authorised' },
  { id: 'fc_data_authorization', letter: 'A', principle: 'A1.2', label: 'Data access can be authorised' },
  { id: 'fc_metadata_persistence', letter: 'A', principle: 'A2', label: 'Metadata stays available' },

  { id: 'fc_metadata_kr_language_weak', letter: 'I', principle: 'I1', label: 'Metadata in a structured format' },
  { id: 'fc_metadata_kr_language_strong', letter: 'I', principle: 'I1', label: 'Metadata in a semantic format' },
  { id: 'fc_data_kr_language_weak', letter: 'I', principle: 'I1', label: 'Data in a structured format' },
  { id: 'fc_data_kr_language_strong', letter: 'I', principle: 'I1', label: 'Data in a semantic format' },
  { id: 'fc_metadata_uses_fair_vocabularies', letter: 'I', principle: 'I2', label: 'Uses known FAIR vocabularies' },
  { id: 'test_FM_I2_M_ResolvabilityOfTerms', letter: 'I', principle: 'I2', label: 'Vocabulary terms resolve' },
  { id: 'fc_metadata_outward_links', letter: 'I', principle: 'I3', label: 'Links to other resources' },

  { id: 'fc_metadata_includes_license_weak', letter: 'R', principle: 'R1.1', label: 'Has a license' },
  { id: 'fc_metadata_includes_license', letter: 'R', principle: 'R1.1', label: 'Has a standard license' },
];
