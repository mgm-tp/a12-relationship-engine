// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type ApplicationModel } from "@com.mgmtp.a12.client/client-core";

import { type SampleAppModule } from "../../../utils/SampleAppModule.js";

import appModel from "./form.appmodel.json" with { type: "json" };

const FormModule: SampleAppModule = {
	id: "relationships.form",
	model: () => appModel as ApplicationModel
};

export default FormModule;
