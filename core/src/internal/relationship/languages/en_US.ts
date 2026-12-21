// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { type RESOURCE_KEYS } from "./keys.js";

/**
 * @internal
 */
export const en_US: typeof RESOURCE_KEYS = {
	extension: {
		relationship: {
			component: {
				"progress-indicator": {
					loading: "Loading"
				},
				"dual-pane": {
					"selected-items": "Selected Elements",
					"available-items": "Available Elements",
					"candidates-empty": "No entries available to select.",
					"links-empty": "Empty selection."
				},
				"drop-down": {
					"edit-link": "Additional properties",
					"result-count": "$resultCount$ of $totalCount$",
					"min-search-length": "Enter at least $count$ characters"
				},
				"table-list": {
					edit: "Edit",
					"edit-dialog": {
						title: "Edit relationship",
						close: "OK",
						cancel: "Cancel",
						veto: {
							title: "Unsaved changes!",
							message: "Do you really want to close? This dialog contains unsaved changes.",
							buttonDiscard: "Discard changes",
							buttonAbort: "Go Back"
						}
					},
					add: "Add"
				}
			}
		}
	}
};
