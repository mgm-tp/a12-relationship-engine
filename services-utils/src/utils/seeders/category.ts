/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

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
