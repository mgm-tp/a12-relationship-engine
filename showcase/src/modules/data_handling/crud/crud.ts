// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type ApplicationModel } from "@com.mgmtp.a12.client/client-core";

import { type SampleAppModule } from "../../../utils/SampleAppModule.js";

import appmodel from "./crud.appmodel.json" with { type: "json" };

const CRUDModule: SampleAppModule = {
	id: "data_handling.crud",
	model: () => appmodel as ApplicationModel
};

export default CRUDModule;
