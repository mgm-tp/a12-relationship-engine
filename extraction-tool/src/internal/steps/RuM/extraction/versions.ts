// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import {
	FORM_MODEL_VERSION,
	OVERVIEW_MODEL_VERSION,
	RESOLVED_MODEL_VERSIONS
} from "../../../../models/resolved-model-versions.js";

export { FORM_MODEL_VERSION, OVERVIEW_MODEL_VERSION, RESOLVED_MODEL_VERSIONS };

/** The canonical version for relationship UI model extraction output. */
export const RUM_VERSION = "2.2.0";

/** Canonical query model version used for all generated query artifacts. */
export const QUERY_MODEL_VERSION = "0.1.0";

/** Legacy synthetic form-model marker that triggers the extraction migration step. */
export const LEGACY_BINDING_FORM_MODEL_VERSION = "1.0.0";

/** Document model version used by committed fixture JSON files. */
export const DOCUMENT_MODEL_VERSION = "29.8.0";

/** Relationship model version used by committed fixture JSON files. */
export const RELATIONSHIP_MODEL_VERSION = "4.0.0";
