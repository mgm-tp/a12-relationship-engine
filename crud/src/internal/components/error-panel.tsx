// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React, { useContext } from "react";
import { useSelector } from "react-redux";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { JsonRpc2Response, type JsonRpc2ResponseError } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { Relationship } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";
import { type Localizer } from "@com.mgmtp.a12.utils/utils-localization/lib/main/index.js";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react/lib/main/index.js";
import { Icon, List, MessageBox, TextOutput } from "@com.mgmtp.a12.widgets/widgets-core";

/** @internal */
export function ErrorPanel({ activityId }: { activityId: string }): React.ReactNode {
	const activityError = useSelector(ActivitySelectors.error(activityId));
	if (!activityError) {
		return null;
	}

	if (activityError.errorCode === "INTERNAL_CLIENT_ERROR") {
		return <MessageBox variant="error" label={activityError.message} icon={<Icon>error</Icon>} />;
	} else if (
		activityError.errorCode === "SAVING_FAILED_ERROR" &&
		Array.isArray(activityError.content) &&
		activityError.content.every(JsonRpc2Response.error.isInstance)
	) {
		return <ServerErrorPanel serverErrors={activityError.content} />;
	} else if (Relationship.Error.ServerError.isInstance(activityError)) {
		return <ServerErrorPanel serverErrors={(activityError as Relationship.Error.ServerError).errors} />;
	} else {
		return null;
	}
}

function ServerErrorPanel({ serverErrors }: { serverErrors: JsonRpc2ResponseError[] }): React.ReactNode {
	const allErrors = serverErrors.map((x) => x.error.data).filter(JsonRpc2Response.Exception.isInstance);
	const errors = allErrors.filter((error) => error.level === "ERROR");
	const warnings = allErrors.filter((error) => error.level === "WARNING");
	const infos = allErrors.filter((error) => error.level === "INFO" || error.level === "DEBUG");
	const messageBoxes: React.ReactNode[] = [];
	if (errors.length > 0) {
		messageBoxes.push(<ServerErrorBox type="error" exceptions={errors} key="error" />);
	}
	if (warnings.length > 0) {
		messageBoxes.push(<ServerErrorBox type="warning" exceptions={warnings} key="warning" />);
	}
	if (infos.length > 0) {
		messageBoxes.push(<ServerErrorBox type="info" exceptions={infos} key="info" />);
	}
	return <>{messageBoxes}</>;
}

function ServerErrorBox({
	exceptions,
	type
}: {
	exceptions: JsonRpc2Response.Exception[];
	type: "error" | "warning" | "info";
}): React.ReactNode {
	const localizer = useContext(LocalizerContext).localizer;
	const messages = exceptions.map(convertToMessage(localizer));
	let content: React.ReactNode;
	let label: React.ReactNode | string | undefined;
	if (messages.length === 1) {
		label = messages[0];
		content = null;
	} else {
		label = type[0].toUpperCase() + type.substring(1);
		content = (
			<List>
				{messages.map((message, index) => (
					<List.Item text={message} key={index} />
				))}
			</List>
		);
	}

	return (
		<MessageBox label={label} variant={type} icon={<Icon>error</Icon>}>
			{content}
		</MessageBox>
	);
}

const convertToMessage = (localizer: Localizer) => (error: JsonRpc2Response.Exception) => {
	const title = localizer({ key: error.title.key, defaults: { en: error.title.default } });
	const description = localizer({
		key: error.description.key,
		defaults: { en: error.description.default }
	});
	return <TextOutput label={title}>{description}</TextOutput>;
};
