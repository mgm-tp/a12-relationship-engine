// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { addRequest } from "../index.js";

import { seederChance } from "./chance.js";

const CATEGORY_DOCUMENT_MODEL_NAME = "Category-document";

/**
 * Accepted product types per category, picked by index rather than by a random draw: adding a
 * draw here would shift the fixed seed's stream and rename every generated document.
 */
const ACCEPTED_PRODUCT_TYPES = [["apparel"], ["footwear"], ["apparel", "accessory"]];

function generateCategory(index: number) {
	const chance = seederChance();

	return {
		Properties: {
			name: `${chance.word({ capitalize: true })} ${chance.pickone(["Category", "Group", "Section"])}`,
			acceptedProductTypes: ACCEPTED_PRODUCT_TYPES[index % ACCEPTED_PRODUCT_TYPES.length].map(
				function acceptedType(value) {
					return { value };
				}
			)
		}
	};
}

export function createCategories(size = 30) {
	return Array.from({ length: size }, (_, index) =>
		addRequest(CATEGORY_DOCUMENT_MODEL_NAME, generateCategory(index), index)
	);
}
