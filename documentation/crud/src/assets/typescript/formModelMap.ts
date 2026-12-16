// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// tag::main[]

import { DefaultFormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";
import type { FormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";
import { RelationshipEngineFactories } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";
import type { ComponentMap, WidgetMap } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

declare const componentMap: ComponentMap;
declare const widgetMap: WidgetMap;

const formModelMap: FormModelMap = {
	...DefaultFormModelMap,
	...RelationshipEngineFactories.createFormModelMap({ componentMap, widgetMap })
};

// end::main[]

export { formModelMap };
