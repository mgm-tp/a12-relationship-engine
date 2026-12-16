// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { addRequest } from "../index.js";

import { seederChance } from "./chance.js";

const BUNDLE_DOCUMENT_MODEL_NAME = "Bundle-document";

function generateBundle() {
	const chance = seederChance();
	const releaseDate = chance.date({ year: chance.integer({ min: 2005, max: 2024 }) }) as Date;

	return {
		Properties: {
			name: `${chance.word({ capitalize: true })} ${chance.pickone(["Bundle", "Pack", "Set", "Kit"])}`,
			price: chance.integer({ min: 50, max: 500 }),
			bundleDescription: chance.sentence({ words: 6 }),
			releaseDate: releaseDate.toISOString().substring(0, 10)
		}
	};
}

export function createBundles(size = 50) {
	return Array.from({ length: size }, (_, index) => addRequest(BUNDLE_DOCUMENT_MODEL_NAME, generateBundle(), index));
}
