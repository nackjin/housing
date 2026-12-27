import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import SurveyShell, { Notice } from '../SurveyShell';
import { SurveyForm } from '../SurveyPage';
import { AccessError, AdminGate } from './ui';
import { describeError, fetchSurvey, submitTestResponse } from '../api';

const Test = ({ user }) => {
    const { surveyId } = useParams();
    const navigate = useNavigate();
    const [state, setState] = useState({});
    useEffect(() => { fetchSurvey(surveyId).then((survey) => setState({ survey, loaded: true })).catch((error) => setState({ error })); }, [surveyId]);
    if (state.error) return <AccessError user={user} error={state.error} message={describeError(state.error)} />;
    if (!state.survey) return <Notice title={state.loaded ? '설문을 찾을 수 없습니다' : '설문을 불러오고 있습니다'} />;
    return (
        <SurveyForm
            survey={state.survey}
            draftKey={`survey-draft-${surveyId}-test`}
            submit={(rid, body) => submitTestResponse(surveyId, rid, body)}
            onDone={() => navigate(`/survey/${surveyId}/complete`, { replace: true, state: { test: true } })}
        />
    );
};

const SurveyTest = () => <SurveyShell test><AdminGate>{(user) => <Test user={user} />}</AdminGate></SurveyShell>;
export default SurveyTest;
