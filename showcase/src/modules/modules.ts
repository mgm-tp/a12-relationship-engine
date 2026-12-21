// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type SampleAppModule } from "../utils/SampleAppModule.js";

import { DataHandlingModules } from "./data_handling/index.js";
import { RelationshipsModules } from "./relationships/index.js";

export const SampleAppModules: SampleAppModule[] = [...DataHandlingModules, ...RelationshipsModules];
