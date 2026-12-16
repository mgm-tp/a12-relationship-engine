// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { initializeKeys } from "@com.mgmtp.a12.utils/utils-localization";

/**
 * Framework-level resource keys for RE view components (constant across all relationship instances).
 *
 * @internal
 */
export const RESOURCE_KEYS = {
	relationshipengine: {
		dropdown: {
			/** Label shown while loading results */
			loading: "",
			/**
			 * Template for result count display.
			 * Placeholders: `$resultCount$`, `$totalCount$`
			 */
			"result-count": "",
			/**
			 * Message shown when search input is below minimum length.
			 * Placeholder: `$count$`
			 */
			"min-search-length": ""
		},
		dialog: {
			/** Default title for the edit dialog */
			title: "",
			confirmation: {
				/** Label for the confirm/OK button in a button confirmation dialog */
				ok: "",
				/** Label for the cancel button in a button confirmation dialog */
				cancel: ""
			}
		},
		variant: {
			selection: {
				/** Title for the variant selection dialog */
				title: ""
			}
		},
		row: {
			/** Screen-reader description of a selected items row whose link is removed but not saved */
			removed: ""
		}
	}
};

initializeKeys(RESOURCE_KEYS);
