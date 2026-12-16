// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import Chance from "chance";

const SEED = "relationship-engine-seed-v1";

let instance: Chance.Chance | undefined;

export function seederChance(): Chance.Chance {
	if (!instance) {
		instance = new Chance(SEED);
	}

	return instance;
}

export function resetSeederChance(): void {
	instance = undefined;
}
