// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { initializeKeys } from "@com.mgmtp.a12.utils/utils-localization";

/**
 * Resource keys for usage with the A12 localization API.
 *
 * Please note that adding new keys to this object is not considered as a breaking change.
 */
export const RESOURCE_KEYS = {
	crud: {
		variant: {
			selection: {
				/** Key of the title for the variant selection model */
				title: "",
				/** Key of the label of the variants for the variant selection model */
				"variant-label": ""
			}
		},
		error: {
			unexpected: {
				/** Key of the title for the generic unclassified save/link error fallback */
				title: "",
				/** Key of the description for the generic unclassified save/link error fallback */
				description: "",
				/** Key for the server's own message, filed dynamically per call rather than from a static default */
				detail: ""
			}
		}
	}
};

initializeKeys(RESOURCE_KEYS);
