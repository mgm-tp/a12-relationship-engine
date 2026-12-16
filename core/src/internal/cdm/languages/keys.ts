// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm
 * @experimental
 */

import { initializeKeys } from "@com.mgmtp.a12.utils/utils-localization";

/**
 * Resource keys for usage with the A12 localization API.
 *
 * Please note that adding new keys to this object is not considered as a breaking change.
 *
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const RESOURCE_KEYS = {
	cdm: {
		variant: {
			selection: {
				/** Key of the title for the variant selection model */
				title: "",
				/** Key of the label of the variants for the variant selection model */
				"variant-label": ""
			}
		},
		subActivity: {
			/**
			 * Key of the label for the button to edit the linked entity in a sub activity
			 *
			 * * Available "placeholder":
			 *    * `$entityLabel$` - the label of the entity in the relationship model
			 */
			editEntity: "",
			/**
			 * Key of the label for the button to add a new linked entity and open it a sub activity
			 *
			 * * Available "placeholder":
			 *    * `$entityLabel$` - the label of the entity in the relationship model
			 */
			addEntity: "",
			/**
			 * Key of the label for the button to open the linked entity in a readonly sub activity
			 *
			 * * Available "placeholder":
			 *    * `$entityLabel$` - the label of the entity in the relationship model
			 */
			openEntity: ""
		}
	}
};

initializeKeys(RESOURCE_KEYS);
