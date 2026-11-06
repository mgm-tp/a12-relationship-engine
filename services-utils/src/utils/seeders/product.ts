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

const PRODUCT_DOCUMENT_MODEL_NAME = "Product-document";

/** Product type per article noun, so the type always matches the generated name. */
const PRODUCT_TYPE_BY_ARTICLE: Record<string, string> = {
	Shirt: "apparel",
	Jacket: "apparel",
	Pants: "apparel",
	Shoes: "footwear",
	Bag: "accessory",
	Hat: "accessory"
};

function generateProduct() {
	const chance = seederChance();
	const releaseDate = chance.date({ year: chance.integer({ min: 1980, max: 2024 }) }) as Date;
	// Same draw order as before — the seed is fixed and existing tests assert generated names.
	const word = chance.word({ capitalize: true });
	const article = chance.pickone(["Shirt", "Shoes", "Bag", "Hat", "Jacket", "Pants"]);

	return {
		Properties: {
			name: `${word} ${article}`,
			type: PRODUCT_TYPE_BY_ARTICLE[article],
			price: chance.integer({ min: 10, max: 3000 }),
			releaseDate: releaseDate.toISOString().substring(0, 10)
		}
	};
}

export function createProducts(size = 50) {
	return Array.from({ length: size }, (_, index) => addRequest(PRODUCT_DOCUMENT_MODEL_NAME, generateProduct(), index));
}
