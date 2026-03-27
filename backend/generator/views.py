from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
import json
import random

# Rule-based text generation templates
TEXT_TEMPLATES = {
    'sale': [
        '🎯 MEGA SALE',
        '💥 LIMITED OFFER',
        '🔥 FLAT 50% OFF',
        '🛍️ BIG DISCOUNT',
        '⚡ FLASH SALE',
        '💰 SAVE BIG'
    ],
    'festival': [
        '🎉 CELEBRATE',
        '✨ JOYFUL OFFERS',
        '🎊 FESTIVAL SPECIAL',
        '🌟 HOLIDAY BONANZA',
        '🎈 FESTIVE DEALS',
        '🎁 FESTIVAL GIFTS'
    ],
    'event': [
        '🚀 JOIN US',
        '📅 DON\'T MISS OUT',
        '⭐ EXCLUSIVE EVENT',
        '🎪 EVENT SPECIAL',
        '📢 COMING SOON',
        '🎯 BE THERE'
    ],
    'announcement': [
        '📢 BREAKING',
        '🔔 NEW UPDATE',
        '⚠️ IMPORTANT NOTICE',
        '📋 ANNOUNCEMENT',
        '🔊 NEWS ALERT',
        '📣 SPECIAL NOTICE'
    ]
}

@csrf_exempt
@require_http_methods(["POST"])
def generate_banner(request):
    """
    API endpoint to generate banner messages based on campaign parameters.
    Accepts POST request with JSON payload containing campaign_name, type, and emotion.
    Returns JSON with generated messages and campaign details.
    """
    try:
        # Parse JSON data from request
        data = json.loads(request.body)
        campaign_name = data.get('campaign_name', '').strip()
        campaign_type = data.get('type', 'sale')
        emotion = data.get('emotion', 'exciting')
        randomness = data.get('randomness', 'medium')

        # Validate required fields
        if not campaign_name:
            return JsonResponse({
                'error': 'Campaign name is required'
            }, status=400)

        # Validate campaign type
        if campaign_type not in TEXT_TEMPLATES:
            return JsonResponse({
                'error': f'Invalid campaign type. Must be one of: {", ".join(TEXT_TEMPLATES.keys())}'
            }, status=400)

        # Generate 3 unique message variations
        messages = generate_messages(campaign_type, randomness)

        # Return response
        return JsonResponse({
            'campaign_name': campaign_name,
            'messages': messages,
            'type': campaign_type,
            'emotion': emotion,
            'randomness': randomness
        })

    except json.JSONDecodeError:
        return JsonResponse({
            'error': 'Invalid JSON payload'
        }, status=400)
    except Exception as e:
        return JsonResponse({
            'error': f'Server error: {str(e)}'
        }, status=500)

def generate_messages(campaign_type, randomness):
    """
    Generate 3 unique message variations based on campaign type and randomness level.
    """
    templates = TEXT_TEMPLATES[campaign_type].copy()

    # Shuffle templates for randomness
    random.shuffle(templates)

    messages = []
    used_templates = set()

    for i in range(3):
        if templates:
            # Get next template
            template = templates.pop(0)

            # Add variation based on randomness
            if randomness == 'high':
                # High randomness: add random elements
                variations = [
                    template,
                    f"{template}\nEXCLUSIVE DEAL",
                    f"{template}\nLIMITED TIME",
                    f"{template}\nDON'T MISS OUT"
                ]
                message = random.choice(variations)
            elif randomness == 'medium':
                # Medium randomness: sometimes add elements
                if random.random() < 0.5:
                    extras = ['EXCLUSIVE', 'LIMITED TIME', 'SPECIAL OFFER']
                    extra = random.choice(extras)
                    message = f"{template}\n{extra}"
                else:
                    message = template
            else:
                # Low randomness: use templates as-is
                message = template

            # Ensure uniqueness
            if message not in used_templates:
                messages.append(message)
                used_templates.add(message)
            else:
                # If duplicate, try again with different variation
                messages.append(f"{template}\nUNIQUE OFFER")
        else:
            # Fallback if we run out of templates
            messages.append(f"🎯 SPECIAL {campaign_type.upper()}")

    return messages
