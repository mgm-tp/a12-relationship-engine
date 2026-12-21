// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type Module } from "@com.mgmtp.a12.client/client-core";

import FormModule from "./form/index.js";
import SimpleCDMModule from "./simpleCDM/index.js";
import StandaloneModule from "./standalone/index.js";

export const RelationshipsModules: Module[] = [FormModule, StandaloneModule, SimpleCDMModule];
