// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { initializeKeys } from "@com.mgmtp.a12.utils/utils-localization";

/**
 * Resource keys for usage with the A12 localization API.
 *
 * Please note that adding new keys to this object is not considered as a breaking change.
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const RESOURCE_KEYS = {
	extension: {
		relationship: {
			component: {
				"progress-indicator": {
					/** Key of the loading indicator text */
					loading: ""
				},
				"dual-pane": {
					/** Key of the label for selected items */
					"selected-items": "",
					/** Key of the label for available items */
					"available-items": "",
					/** Key of the text for an empty candidate table */
					"candidates-empty": "",
					/** Key of the text for an empty link table */
					"links-empty": ""
				},
				"drop-down": {
					/** Key of the button for modifying additional properties of relationships */
					"edit-link": "",
					/**
					 * Key of the text for result count
					 *
					 * Available "placeholder":
					 * * `{resultCount}` - Number of result
					 * * `{totalCount}` - Number of total results
					 */
					"result-count": "",
					/**
					 * Key of the text shown when the search input is below the minimum required length.
					 * This value is usually derived from Data Services properties.
					 * Available "placeholder":
					 * * `{count}` - Minimum number of characters required
					 */
					"min-search-length": ""
				},
				"table-list": {
					/** Key of the edit button */
					edit: "",
					"edit-dialog": {
						/** Key of the title of the edit dialog */
						title: "",
						/** Key of the close button of the edit dialog */
						close: "",
						/** Key of the cancel button of the edit dialog */
						cancel: "",
						veto: {
							/** Key of the veto dialog title */
							title: "",
							/** Key of the veto dialog message */
							message: "",
							/** Key of the veto dialog discard button label */
							buttonDiscard: "",
							/** Key of the veto dialog abort button label*/
							buttonAbort: ""
						}
					},
					/** Key of the add button */
					add: ""
				}
			}
		}
	}
};

initializeKeys(RESOURCE_KEYS);
