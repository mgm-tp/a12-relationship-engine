// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { initializeKeys } from "@com.mgmtp.a12.utils/utils-localization/lib/main/index.js";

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
		}
	}
};

initializeKeys(RESOURCE_KEYS);
